import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { StateGraph, Annotation } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { createClient } from "@supabase/supabase-js";
import { tool } from "@langchain/core/tools";
import { z } from "zod";

// 1. Setup Supabase & Gemini
// Initialize conditionally so build doesn't fail if env vars are missing
const supabaseUrl = process.env.SUPABASE_URL || "http://localhost:54321";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "dummy-key";
const supabase = createClient(supabaseUrl, supabaseKey);

const model = new ChatGoogleGenerativeAI({
  model: "gemini-flash-latest",
  apiKey: process.env.GOOGLE_API_KEY || "dummy-key",
});

// 2. Define the Vector Search Tool (RAG)
const knowledgeBaseTool = tool(
  async ({ query }) => {
    try {
      const embeddings = new GoogleGenerativeAIEmbeddings({ apiKey: process.env.GOOGLE_API_KEY || "dummy-key" });
      const vector = await embeddings.embedQuery(query);
      
      const { data, error } = await supabase.rpc("match_documents", {
        query_embedding: vector,
        match_threshold: 0.5,
        match_count: 3,
      });

      if (error) {
        console.error("Supabase vector search error:", error);
        return "Error searching the knowledge base. Please try again.";
      }
      
      return JSON.stringify(data && data.length > 0 ? data : "No relevant info found.");
    } catch (e) {
      console.error("Tool execution error:", e);
      return "An error occurred while searching the knowledge base.";
    }
  },
  {
    name: "query_knowledge_base",
    description: "Queries the private documentation for technical answers.",
    schema: z.object({ query: z.string() }),
  }
);

const tools = [knowledgeBaseTool];
const toolNode = new ToolNode(tools);

// 3. Define the Graph State
const AgentState = Annotation.Root({
  messages: Annotation<any[]>({
    reducer: (x, y) => x.concat(y),
  }),
});

// 4. Define the logic to call the model
async function callModel(state: typeof AgentState.State) {
  const { messages } = state;
  const modelWithTools = model.bindTools(tools);
  const response = await modelWithTools.invoke(messages);
  return { messages: [response] };
}

// 5. Define the Graph Workflow
const workflow = new StateGraph(AgentState)
  .addNode("agent", callModel)
  .addNode("tools", toolNode)
  .addEdge("__start__", "agent")
  .addConditionalEdges("agent", (state) => {
    const lastMessage = state.messages[state.messages.length - 1];
    if (lastMessage.tool_calls && lastMessage.tool_calls.length > 0) {
      return "tools";
    }
    return "__end__";
  })
  .addEdge("tools", "agent");

export const agentExecutor = workflow.compile();
