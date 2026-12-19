import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.91.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ==================== INPUT VALIDATION ====================

interface MVPLane {
  id: string;
  targetUser: string;
  coreProblem: string;
  primaryAction: string;
}

interface TradeoffRating {
  level: "low" | "medium" | "high";
  explanation: string;
}

interface LaneTradeoffs {
  laneId: string;
  userUrgency: TradeoffRating;
  easeOfValidation: TradeoffRating;
  scopeDiscipline: TradeoffRating;
  differentiation: TradeoffRating;
  founderLeverage: TradeoffRating;
}

interface CommitmentOutput {
  targetUser: string;
  coreProblem: string;
  oneActionMVP: string;
  notBuilding: string[];
  biggestRisk: string;
  nextStep: string;
}

interface MVPSlide {
  title: string;
  content: string[];
}

// Validation constants
const MAX_IDEA_LENGTH = 2000;
const MAX_STRING_LENGTH = 500;
const MAX_LANES = 5;
const VALID_TYPES = ["lanes", "tradeoffs", "commitment", "slides", "spec"] as const;

type RequestType = typeof VALID_TYPES[number];

function sanitizeString(input: unknown, maxLength: number): string {
  if (typeof input !== "string") {
    throw new Error("Expected a string value");
  }
  // Trim and limit length
  const sanitized = input.trim().slice(0, maxLength);
  if (sanitized.length === 0) {
    throw new Error("String value cannot be empty");
  }
  return sanitized;
}

function validateType(type: unknown): RequestType {
  if (!VALID_TYPES.includes(type as RequestType)) {
    throw new Error(`Invalid type. Must be one of: ${VALID_TYPES.join(", ")}`);
  }
  return type as RequestType;
}

function validateIdea(idea: unknown): string {
  return sanitizeString(idea, MAX_IDEA_LENGTH);
}

function validateLane(lane: unknown): MVPLane {
  if (!lane || typeof lane !== "object") {
    throw new Error("Invalid lane object");
  }
  const l = lane as Record<string, unknown>;
  return {
    id: sanitizeString(l.id, 50),
    targetUser: sanitizeString(l.targetUser, MAX_STRING_LENGTH),
    coreProblem: sanitizeString(l.coreProblem, MAX_STRING_LENGTH),
    primaryAction: sanitizeString(l.primaryAction, MAX_STRING_LENGTH),
  };
}

function validateLanes(lanes: unknown): MVPLane[] {
  if (!Array.isArray(lanes)) {
    throw new Error("Lanes must be an array");
  }
  if (lanes.length === 0 || lanes.length > MAX_LANES) {
    throw new Error(`Lanes must have 1-${MAX_LANES} items`);
  }
  return lanes.map(validateLane);
}

function validateCommitment(commitment: unknown): CommitmentOutput {
  if (!commitment || typeof commitment !== "object") {
    throw new Error("Invalid commitment object");
  }
  const c = commitment as Record<string, unknown>;
  
  if (!Array.isArray(c.notBuilding)) {
    throw new Error("notBuilding must be an array");
  }
  
  return {
    targetUser: sanitizeString(c.targetUser, MAX_STRING_LENGTH),
    coreProblem: sanitizeString(c.coreProblem, MAX_STRING_LENGTH),
    oneActionMVP: sanitizeString(c.oneActionMVP, MAX_STRING_LENGTH),
    notBuilding: c.notBuilding.map((item: unknown) => sanitizeString(item, MAX_STRING_LENGTH)),
    biggestRisk: sanitizeString(c.biggestRisk, MAX_STRING_LENGTH),
    nextStep: sanitizeString(c.nextStep, MAX_STRING_LENGTH),
  };
}

// ==================== AUTHENTICATION ====================

async function authenticateRequest(req: Request): Promise<string> {
  const authHeader = req.headers.get("Authorization");
  
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Missing or invalid authorization header");
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase configuration missing");
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const token = authHeader.replace("Bearer ", "");
  const { data, error } = await supabase.auth.getUser(token);
  
  if (error || !data?.user) {
    throw new Error("Invalid or expired authentication token");
  }

  return data.user.id;
}

// ==================== MODEL CALL ====================
// Uses ANTHROPIC_API_KEY when it is set (Supabase secret). Falls back to the Lovable
// AI gateway so the app keeps working until the secret is added.

class AiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") ?? "claude-sonnet-5-5";

// Best-effort per-user limiter. Edge instances are short-lived, so this blunts
// runaway loops rather than guaranteeing a hard cap.
const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_MAX = 40;
const hits = new Map<string, number[]>();
function overRateLimit(userId: string): boolean {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    hits.set(userId, recent);
    return true;
  }
  recent.push(now);
  hits.set(userId, recent);
  return false;
}

interface ToolDef {
  type?: string;
  function: { name: string; description: string; parameters: Record<string, unknown> };
}
interface ToolChoice {
  type?: string;
  function?: { name?: string };
}
interface AnthropicBlock {
  type: string;
  input?: unknown;
}

async function callAnthropic(apiKey: string, system: string, user: string, tools: ToolDef[], toolChoice: ToolChoice | undefined) {
  const tool = tools[0]?.function;
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 4096,
      system: `${system}\n\nRespond only by calling the ${toolChoice?.function?.name ?? tool.name} tool.`,
      messages: [{ role: "user", content: user }],
      tools: [{ name: tool.name, description: tool.description, input_schema: tool.parameters }],
      // This model rejects a forced tool_choice, so use auto with a single tool plus the instruction above.
      tool_choice: { type: "auto" },
    }),
  });
  if (!response.ok) {
    console.error("Anthropic error:", response.status, await response.text());
    if (response.status === 429 || response.status === 529) throw new AiError(429, "Rate limit exceeded. Please try again in a moment.");
    throw new AiError(502, "AI service error");
  }
  const data = await response.json();
  const block = (data.content as AnthropicBlock[] | undefined)?.find((b) => b.type === "tool_use");
  if (!block?.input) throw new Error("No valid response from AI");
  return block.input;
}

// ==================== MAIN HANDLER ====================

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate the request first
    let userId: string;
    try {
      userId = await authenticateRequest(req);
    } catch (authError) {
      return new Response(
        JSON.stringify({ error: authError instanceof Error ? authError.message : "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (overRateLimit(userId)) {
      return new Response(JSON.stringify({ error: "Too many requests. Please wait a bit and try again." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse and validate request body
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON body" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Validate the type field
    let type: RequestType;
    try {
      type = validateType(body.type);
    } catch (e) {
      return new Response(
        JSON.stringify({ error: e instanceof Error ? e.message : "Invalid type" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!ANTHROPIC_API_KEY && !LOVABLE_API_KEY) {
      throw new Error("No AI key configured. Set ANTHROPIC_API_KEY as a Supabase secret.");
    }

    let systemPrompt = "";
    let userPrompt = "";
    let tools: ToolDef[] = [];
    let toolChoice: ToolChoice | undefined = undefined;

    switch (type) {
      case "lanes": {
        const idea = validateIdea(body.idea);
        
        systemPrompt = `You are an expert product coach helping founders decide what MVP to build. 
You help non-technical founders focus on what matters most by generating distinct MVP lanes.
Each lane represents a different strategic starting point - not just feature variations.
Be opinionated and push for clarity. The goal is to force a decision, not endless exploration.`;
        
        userPrompt = `Based on this founder's idea: "${idea}"

Generate exactly 3 distinct MVP lanes. Each lane should represent a fundamentally different approach to solving the problem, targeting different users or addressing different aspects of the problem.

Make each lane specific and actionable. Avoid vague descriptions.`;

        tools = [{
          type: "function",
          function: {
            name: "generate_lanes",
            description: "Generate 3 distinct MVP lanes based on the founder's idea",
            parameters: {
              type: "object",
              properties: {
                lanes: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string", description: "Unique identifier like lane-1, lane-2, lane-3" },
                      targetUser: { type: "string", description: "Specific description of who this MVP is for" },
                      coreProblem: { type: "string", description: "The specific problem this lane addresses" },
                      primaryAction: { type: "string", description: "The one action users take in this MVP" }
                    },
                    required: ["id", "targetUser", "coreProblem", "primaryAction"],
                    additionalProperties: false
                  },
                  minItems: 3,
                  maxItems: 3
                }
              },
              required: ["lanes"],
              additionalProperties: false
            }
          }
        }];
        toolChoice = { type: "function", function: { name: "generate_lanes" } };
        break;
      }

      case "tradeoffs": {
        const idea = validateIdea(body.idea);
        const lanes = validateLanes(body.lanes);
        
        systemPrompt = `You are an expert product coach evaluating MVP tradeoffs.
Be honest and critical. Not every lane is equally strong.
Evaluate each criterion independently and provide specific, actionable explanations.`;

        userPrompt = `Evaluate these MVP lanes for a founder's idea: "${idea}"

Lanes to evaluate:
${lanes.map((l: MVPLane, i: number) => `
Lane ${i + 1} (${l.id}):
- Target User: ${l.targetUser}
- Core Problem: ${l.coreProblem}
- Primary Action: ${l.primaryAction}
`).join("\n")}

Rate each lane on these criteria:
1. User Urgency: How immediate and painful is the problem?
2. Ease of Validation: How quickly can this be tested with real users?
3. Scope Discipline: How easy is it to keep this focused and avoid feature creep?
4. Differentiation: How unique is this approach compared to existing solutions?
5. Founder Leverage: Can a solo/small team build and maintain this?`;

        tools = [{
          type: "function",
          function: {
            name: "evaluate_tradeoffs",
            description: "Evaluate each MVP lane on the 5 criteria",
            parameters: {
              type: "object",
              properties: {
                tradeoffs: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      laneId: { type: "string" },
                      userUrgency: {
                        type: "object",
                        properties: {
                          level: { type: "string", enum: ["low", "medium", "high"] },
                          explanation: { type: "string", description: "Brief explanation (10-15 words)" }
                        },
                        required: ["level", "explanation"],
                        additionalProperties: false
                      },
                      easeOfValidation: {
                        type: "object",
                        properties: {
                          level: { type: "string", enum: ["low", "medium", "high"] },
                          explanation: { type: "string" }
                        },
                        required: ["level", "explanation"],
                        additionalProperties: false
                      },
                      scopeDiscipline: {
                        type: "object",
                        properties: {
                          level: { type: "string", enum: ["low", "medium", "high"] },
                          explanation: { type: "string" }
                        },
                        required: ["level", "explanation"],
                        additionalProperties: false
                      },
                      differentiation: {
                        type: "object",
                        properties: {
                          level: { type: "string", enum: ["low", "medium", "high"] },
                          explanation: { type: "string" }
                        },
                        required: ["level", "explanation"],
                        additionalProperties: false
                      },
                      founderLeverage: {
                        type: "object",
                        properties: {
                          level: { type: "string", enum: ["low", "medium", "high"] },
                          explanation: { type: "string" }
                        },
                        required: ["level", "explanation"],
                        additionalProperties: false
                      }
                    },
                    required: ["laneId", "userUrgency", "easeOfValidation", "scopeDiscipline", "differentiation", "founderLeverage"],
                    additionalProperties: false
                  }
                }
              },
              required: ["tradeoffs"],
              additionalProperties: false
            }
          }
        }];
        toolChoice = { type: "function", function: { name: "evaluate_tradeoffs" } };
        break;
      }

      case "commitment": {
        const idea = validateIdea(body.idea);
        const selectedLane = validateLane(body.selectedLane);
        
        systemPrompt = `You are an expert product coach helping founders commit to a clear MVP direction.
Be specific and actionable. Push for focus and clarity.
Help them understand what NOT to build as much as what to build.`;

        userPrompt = `The founder has committed to this MVP lane:
- Target User: ${selectedLane.targetUser}
- Core Problem: ${selectedLane.coreProblem}
- Primary Action: ${selectedLane.primaryAction}

For the original idea: "${idea}"

Generate a commitment document that includes:
1. A refined target user description
2. The core problem statement
3. The one-action MVP definition
4. 4 specific things they are NOT building (to maintain focus)
5. The biggest risk to validate first
6. A concrete next step they can take this week`;

        tools = [{
          type: "function",
          function: {
            name: "generate_commitment",
            description: "Generate a commitment document for the chosen MVP lane",
            parameters: {
              type: "object",
              properties: {
                targetUser: { type: "string" },
                coreProblem: { type: "string" },
                oneActionMVP: { type: "string" },
                notBuilding: { 
                  type: "array", 
                  items: { type: "string" },
                  minItems: 4,
                  maxItems: 4
                },
                biggestRisk: { type: "string" },
                nextStep: { type: "string", description: "Specific, actionable step with timeline" }
              },
              required: ["targetUser", "coreProblem", "oneActionMVP", "notBuilding", "biggestRisk", "nextStep"],
              additionalProperties: false
            }
          }
        }];
        toolChoice = { type: "function", function: { name: "generate_commitment" } };
        break;
      }

      case "slides": {
        const commitment = validateCommitment(body.commitment);
        
        systemPrompt = `You are an expert at creating clear, compelling MVP pitch slides.
Keep each slide focused on ONE idea. Use plain language.
These slides should tell a story that builds toward action.`;

        userPrompt = `Create 6 MVP prototype slides based on this commitment:
- Target User: ${commitment.targetUser}
- Core Problem: ${commitment.coreProblem}
- One-Action MVP: ${commitment.oneActionMVP}
- Not Building: ${commitment.notBuilding.join(", ")}
- Biggest Risk: ${commitment.biggestRisk}
- Next Step: ${commitment.nextStep}

Create slides for:
1. The Problem - Who and what pain
2. Current Solutions - Why they fall short
3. Our MVP Approach - The focused solution
4. User Flow - Step by step journey
5. Success Criteria - Measurable outcomes
6. Next Validation Step - Immediate action`;

        tools = [{
          type: "function",
          function: {
            name: "generate_slides",
            description: "Generate 6 MVP prototype slides",
            parameters: {
              type: "object",
              properties: {
                slides: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      content: { 
                        type: "array", 
                        items: { type: "string" },
                        description: "3-4 bullet points per slide"
                      }
                    },
                    required: ["title", "content"],
                    additionalProperties: false
                  },
                  minItems: 6,
                  maxItems: 6
                }
              },
              required: ["slides"],
              additionalProperties: false
            }
          }
        }];
        toolChoice = { type: "function", function: { name: "generate_slides" } };
        break;
      }

      case "spec": {
        const commitment = validateCommitment(body.commitment);
        
        systemPrompt = `You are an expert at writing clear, actionable MVP specifications.
Be concise but complete. Focus on clarity and commitment.`;

        userPrompt = `Create an MVP specification document based on this commitment:
- Target User: ${commitment.targetUser}
- Core Problem: ${commitment.coreProblem}
- One-Action MVP: ${commitment.oneActionMVP}
- Not Building: ${commitment.notBuilding.join(", ")}
- Biggest Risk: ${commitment.biggestRisk}
- Next Step: ${commitment.nextStep}

Generate a comprehensive spec with problem statement, target user, MVP definition, what we're not building, success criteria, key assumptions, biggest risk, and next milestone.`;

        tools = [{
          type: "function",
          function: {
            name: "generate_spec",
            description: "Generate an MVP specification document as markdown",
            parameters: {
              type: "object",
              properties: {
                spec: { type: "string", description: "Full markdown specification document" }
              },
              required: ["spec"],
              additionalProperties: false
            }
          }
        }];
        toolChoice = { type: "function", function: { name: "generate_spec" } };
        break;
      }

      default:
        throw new Error(`Unknown type: ${type}`);
    }

    if (ANTHROPIC_API_KEY) {
      try {
        const result = await callAnthropic(ANTHROPIC_API_KEY, systemPrompt, userPrompt, tools, toolChoice);
        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (e) {
        if (e instanceof AiError) {
          return new Response(JSON.stringify({ error: e.message }), {
            status: e.status,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        throw e;
      }
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        tools,
        tool_choice: toolChoice,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI service error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (!toolCall?.function?.arguments) {
      throw new Error("No valid response from AI");
    }

    const result = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("generate-mvp error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
