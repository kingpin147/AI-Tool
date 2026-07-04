"use client";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, User, Database, Loader2 } from "lucide-react";

type Message = {
  role: "user" | "ai";
  content: string;
  toolsUsed?: string[];
};

export default function ChatPage() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    
    const userMessage: Message = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input }),
      });
      
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Failed to fetch");

      setMessages((prev) => [
        ...prev, 
        { 
          role: "ai", 
          content: data.output,
          toolsUsed: data.toolsUsed 
        }
      ]);
    } catch (error: any) {
      setMessages((prev) => [
        ...prev, 
        { role: "ai", content: `Error: ${error.message}` }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-blue-900/20 to-transparent pointer-events-none z-0" />
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-600/20 rounded-full blur-[100px] pointer-events-none z-0" />
      <div className="absolute top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-[100px] pointer-events-none z-0" />

      <header className="flex items-center justify-between px-8 py-6 z-10 border-b border-border/50 bg-background/50 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">NexusMind</h1>
            <p className="text-xs text-muted-foreground">Autonomous Research Agent</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-muted text-muted-foreground border border-border">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          System Online
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-8 z-10 custom-scrollbar">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col items-center justify-center h-[50vh] text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-600/20 flex items-center justify-center border border-blue-500/30">
                <Database className="w-8 h-8 text-blue-400" />
              </div>
              <h2 className="text-2xl font-bold">Welcome to NexusMind</h2>
              <p className="text-muted-foreground max-w-md">
                I am your autonomous research assistant. Ask me anything about your private knowledge base, and I will find the answers for you.
              </p>
            </motion.div>
          ) : (
            <AnimatePresence>
              {messages.map((m, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`flex max-w-[80%] gap-3 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                    <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center mt-1 ${
                      m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground border border-border"
                    }`}>
                      {m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    
                    <div className="flex flex-col gap-1.5">
                      {m.toolsUsed && m.toolsUsed.length > 0 && (
                        <div className="flex items-center gap-1.5 text-xs text-blue-400 font-medium px-1">
                          <Database className="w-3 h-3" />
                          <span>Searched knowledge base</span>
                        </div>
                      )}
                      <div className={`p-4 rounded-2xl ${
                        m.role === "user" 
                          ? "bg-primary text-primary-foreground rounded-tr-sm" 
                          : "bg-muted/50 border border-border backdrop-blur-sm rounded-tl-sm text-foreground leading-relaxed"
                      }`}>
                        {m.content}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}

          {loading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="flex max-w-[80%] gap-3 flex-row">
                <div className="w-8 h-8 shrink-0 rounded-full bg-muted text-foreground border border-border flex items-center justify-center mt-1">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-xs text-blue-400 font-medium px-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Agent is thinking...</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-muted/50 border border-border backdrop-blur-sm rounded-tl-sm text-foreground flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" />
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "0.2s" }} />
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "0.4s" }} />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="p-4 md:p-8 z-10 bg-gradient-to-t from-background via-background to-transparent">
        <div className="max-w-3xl mx-auto relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
          <div className="relative flex items-end gap-2 bg-card border border-border rounded-2xl p-2 shadow-xl">
            <textarea 
              className="flex-1 max-h-32 min-h-[44px] bg-transparent border-0 resize-none p-3 focus:ring-0 text-foreground placeholder:text-muted-foreground" 
              value={input} 
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask about your documents..."
              rows={1}
            />
            <button 
              onClick={sendMessage} 
              disabled={!input.trim() || loading}
              className="shrink-0 w-11 h-11 bg-primary text-primary-foreground rounded-xl flex items-center justify-center disabled:opacity-50 transition-transform active:scale-95 hover:bg-primary/90"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
          <div className="text-center mt-3 text-xs text-muted-foreground">
            NexusMind uses Gemini 1.5 Flash and pgvector for semantic search.
          </div>
        </div>
      </footer>
    </div>
  );
}
