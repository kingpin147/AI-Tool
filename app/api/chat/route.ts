import { NextResponse } from "next/server";
import { agentExecutor } from "@/lib/agent";
import { HumanMessage } from "@langchain/core/messages";

export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const result = await agentExecutor.invoke({
      messages: [new HumanMessage(message)],
    });

    const lastMessage = result.messages[result.messages.length - 1];
    
    // Add logic to check if tools were called to give the frontend an idea of the thought process
    let toolCalls: string[] = [];
    result.messages.forEach((m: any) => {
       if (m.tool_calls && m.tool_calls.length > 0) {
           toolCalls.push(...m.tool_calls.map((tc: any) => tc.name));
       }
    });

    return NextResponse.json({ 
      output: lastMessage.content,
      toolsUsed: toolCalls
    });
  } catch (e: any) {
    console.error("API Route Error:", e);
    return NextResponse.json({ error: e.message || "An unexpected error occurred" }, { status: 500 });
  }
}
