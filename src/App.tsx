import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Sparkles, 
  MessageSquare, 
  X, 
  Image as ImageIcon,
  Table as TableIcon,
  Type,
  Layout,
  ChevronRight,
  Loader2,
  Bot,
  User,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';

// --- Types ---

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  visual?: VisualExample;
  image?: string; // AI generated image
  userImage?: string; // User uploaded image
  isGeneratingImage?: boolean;
}

interface VisualExample {
  type: 'paragraph' | 'table' | 'layers' | 'grid';
  props: any;
}

// --- Bot Logic ---

const INDESIGN_BOT_INSTRUCTION = `You are an elite Adobe InDesign Production Expert. 
Your goal is to provide technical, precise, and concise answers about InDesign production, styling, and document architecture.

STRICT RULES:
1. Focus ONLY on Adobe InDesign.
2. Use Markdown for formatting (bold, lists, tables).
3. If the user asks for a visual illustration or example of a technical structure (like a table grid, paragraph style, or page layout), you MUST include a JSON block at the end of your response in this EXACT format:
   [VISUAL: {"type": "table", "props": {"columns": 5, "totalWidth": 540, "columnWidths": [189, 108, 108, 81, 54], "percentages": [35, 20, 20, 15, 10], "label": "Financial_Grid"}}]
   
   Available Visual Types:
   - "paragraph": { "fontSize": number, "leading": number, "spaceAfter": number, "label": string, "color": string }
   - "table": { "columns": number, "totalWidth": number, "columnWidths": number[], "percentages": number[], "label": string }
   - "grid": { "pageSize": string, "margins": { "top": number, "bottom": number, "inside": number, "outside": number }, "columns": number }

4. If the user specifically asks for an "illustration image" or a "realistic picture" of a concept, include this command at the end:
   [GENERATE_IMAGE: "a highly detailed technical illustration of [concept] in a professional Adobe InDesign interface style"]

Keep your tone professional, expert, and helpful.`;

// --- Components ---

const VisualRenderer = ({ visual }: { visual: VisualExample }) => {
  if (!visual?.props) return null;

  if (visual.type === 'paragraph') {
    const { fontSize, leading, spaceAfter, label, color = '#ffffff' } = visual.props;
    if (fontSize === undefined || leading === undefined) return null;
    return (
      <div className="mt-4 p-5 bg-zinc-900/50 border border-zinc-800 rounded-xl shadow-inner overflow-hidden">
        <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-2">
          <div className="flex items-center gap-2">
            <Type className="w-3 h-3 text-orange-500" />
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Paragraph Style</span>
          </div>
          <span className="text-[10px] font-mono text-orange-400 border border-orange-400/30 px-2 py-0.5 rounded bg-orange-400/5">[{label}]</span>
        </div>
        <div className="space-y-4">
          <div className="relative">
            <div style={{ fontSize: `${fontSize}px`, lineHeight: `${leading}px`, color }} className="font-serif italic">
              Sample Heading Text
            </div>
            <div className="absolute -left-4 top-0 bottom-0 w-1 flex flex-col justify-between">
              <div className="h-px w-2 bg-zinc-700" />
              <div className="h-full border-l border-zinc-700 border-dashed" />
              <div className="h-px w-2 bg-zinc-700" />
              <div className="absolute top-1/2 -left-10 -translate-y-1/2 text-[8px] text-zinc-500 font-mono -rotate-90">LD: {leading}pt</div>
            </div>
          </div>
          <div className="h-px bg-orange-500/30 relative" style={{ marginTop: `${spaceAfter}px` }}>
            <div className="absolute -top-3 right-0 text-[8px] text-orange-500 font-mono">{spaceAfter}pt Space After</div>
          </div>
          <div className="text-zinc-500 text-[11px] leading-relaxed font-sans">
            This is a preview of the paragraph style with {fontSize}pt size and {leading}pt leading. The spacing below is {spaceAfter}pt.
          </div>
        </div>
      </div>
    );
  }
  
  if (visual.type === 'table') {
    const { columns, totalWidth, columnWidths, percentages, label } = visual.props;
    if (!columnWidths || !percentages || !totalWidth) return null;
    return (
      <div className="mt-4 p-5 bg-zinc-900/50 border border-zinc-800 rounded-xl shadow-inner">
        <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-2">
          <div className="flex items-center gap-2">
            <TableIcon className="w-3 h-3 text-orange-500" />
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Table Structure</span>
          </div>
          <span className="text-[10px] font-mono text-orange-400 border border-orange-400/30 px-2 py-0.5 rounded bg-orange-400/5">[{label}]</span>
        </div>
        
        <div className="mb-4 flex items-center justify-between text-[10px] font-mono text-zinc-500">
          <span>Total Width: {totalWidth}pt</span>
          <span>Columns: {columns}</span>
        </div>

        <div className="relative border border-zinc-700 rounded-lg overflow-hidden bg-zinc-950">
          <div className="flex h-20">
            {columnWidths.map((width: number, i: number) => (
              <div 
                key={i} 
                className={`border-r border-zinc-700 flex flex-col items-center justify-center p-1 text-center group relative ${i % 2 === 0 ? 'bg-zinc-900/50' : 'bg-zinc-900/20'}`}
                style={{ width: `${(width / totalWidth) * 100}%` }}
              >
                <span className="text-[10px] font-bold text-white mb-1">{percentages[i]}%</span>
                <span className="text-[8px] text-zinc-500 font-mono">{width}pt</span>
                <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-orange-500 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (visual.type === 'grid') {
    const { pageSize, margins, columns } = visual.props;
    if (!margins || !columns) return null;
    return (
      <div className="mt-4 p-5 bg-zinc-900/50 border border-zinc-800 rounded-xl shadow-inner">
        <div className="flex items-center gap-2 mb-4 border-b border-zinc-800 pb-2">
          <Layout className="w-3 h-3 text-orange-500" />
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Page Grid</span>
        </div>
        <div className="flex justify-center">
          <div className="w-32 h-44 bg-zinc-950 border border-zinc-700 rounded relative shadow-2xl">
            <div 
              className="absolute border border-orange-500/30 border-dashed" 
              style={{ 
                top: `${margins.top}px`, 
                bottom: `${margins.bottom}px`, 
                left: `${margins.inside}px`, 
                right: `${margins.outside}px`,
              }} 
            />
            <div className="absolute inset-0 flex justify-between px-4 py-4 gap-2 opacity-10">
              {Array.from({ length: columns }).map((_, i) => (
                <div key={i} className="flex-1 bg-orange-500/20 border border-orange-500/30 rounded-sm" />
              ))}
            </div>
            <div className="absolute -bottom-6 left-0 right-0 text-[8px] text-zinc-600 font-mono text-center uppercase">{pageSize}</div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history
  useEffect(() => {
    const saved = localStorage.getItem('indesign_chat_history');
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
        setMessages([{ 
          id: '1', 
          role: 'model', 
          text: "Welcome to the InDesign Expert Chatbot. I'm here to help you with technical production, styling, and document architecture. How can I assist you today?" 
        }]);
      }
    } else {
      setMessages([{ 
        id: '1', 
        role: 'model', 
        text: "Welcome to the InDesign Expert Chatbot. I'm here to help you with technical production, styling, and document architecture. How can I assist you today?" 
      }]);
    }
  }, []);

  // Save history
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('indesign_chat_history', JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedFile(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const generateImage = async (prompt: string, messageId: string) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          imageConfig: {
            aspectRatio: "16:9",
            imageSize: "1K"
          }
        }
      });

      let imageUrl = '';
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (imageUrl) {
        setMessages(prev => prev.map(m => 
          m.id === messageId ? { ...m, image: imageUrl, isGeneratingImage: false } : m
        ));
      }
    } catch (error) {
      console.error("Image generation failed", error);
      setMessages(prev => prev.map(m => 
        m.id === messageId ? { ...m, isGeneratingImage: false } : m
      ));
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedFile) || loading) return;

    const userMsg = input;
    const userFile = selectedFile;
    const userMsgId = Date.now().toString();
    
    setInput('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    setMessages(prev => [...prev, { 
      id: userMsgId, 
      role: 'user', 
      text: userMsg || (userFile ? "Analying this file..." : ""), 
      userImage: userFile || undefined 
    }]);
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const contents = messages.concat({ 
        id: userMsgId, 
        role: 'user', 
        text: userMsg, 
        userImage: userFile || undefined 
      }).map(m => {
        const parts: any[] = [];
        if (m.userImage) {
          const [header, data] = m.userImage.split(';base64,');
          const mimeType = header.split(':')[1];
          parts.push({
            inlineData: {
              mimeType,
              data
            }
          });
        }
        parts.push({ text: m.text || "Please analyze the attached content." });
        return { role: m.role, parts };
      });

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents,
        config: {
          systemInstruction: INDESIGN_BOT_INSTRUCTION,
          temperature: 0.2,
        }
      });

      const fullText = response.text || "I'm sorry, I couldn't process that.";
      let cleanText = fullText;
      let visual: VisualExample | undefined;
      let imagePrompt: string | undefined;

      // Robust visual JSON extraction
      const visualMatch = fullText.match(/\[VISUAL: ({.*?})\]/s);
      if (visualMatch) {
        try {
          visual = JSON.parse(visualMatch[1]);
          cleanText = cleanText.replace(/\[VISUAL: {.*?}\]/s, '').trim();
        } catch (e) {
          console.error("Failed to parse visual JSON", e);
        }
      }

      // Image generation command extraction
      const imageMatch = fullText.match(/\[GENERATE_IMAGE: "(.*?)"\]/);
      if (imageMatch) {
        imagePrompt = imageMatch[1];
        cleanText = cleanText.replace(/\[GENERATE_IMAGE: ".*?"\]/, '').trim();
      }

      const modelMsgId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, { 
        id: modelMsgId, 
        role: 'model', 
        text: cleanText, 
        visual,
        isGeneratingImage: !!imagePrompt
      }]);

      if (imagePrompt) {
        generateImage(imagePrompt, modelMsgId);
      }

    } catch (error) {
      setMessages(prev => [...prev, { 
        id: Date.now().toString(), 
        role: 'model', 
        text: "Error connecting to the expert bot. Please try again." 
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-300 font-sans selection:bg-orange-500/30 overflow-hidden">
      {/* Header */}
      <header className="h-16 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md px-6 flex justify-between items-center z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(249,115,22,0.4)]">
            <Bot className="w-5 h-5 text-zinc-950" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-tight">InDesign Expert</h1>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">System Online</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => {
              if (window.confirm("Are you sure you want to clear the chat history?")) {
                localStorage.removeItem('indesign_chat_history');
                setMessages([{ id: '1', role: 'model', text: "Chat history cleared. How can I help you?" }]);
              }
            }}
            className="p-2 text-zinc-500 hover:text-white transition-colors"
            title="Clear Chat"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-hidden relative flex flex-col">
        <div 
          ref={scrollRef} 
          className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent"
        >
          <div className="max-w-3xl mx-auto w-full space-y-8">
            {messages.map((m) => (
              <motion.div 
                key={m.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center border ${
                  m.role === 'user' ? 'bg-zinc-800 border-zinc-700' : 'bg-orange-500/10 border-orange-500/20'
                }`}>
                  {m.role === 'user' ? <User className="w-4 h-4 text-zinc-400" /> : <Bot className="w-4 h-4 text-orange-500" />}
                </div>

                <div className={`flex flex-col gap-2 max-w-[85%] ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  {m.userImage && (
                    <div className="mb-2 rounded-xl overflow-hidden border border-zinc-800 shadow-lg max-w-xs">
                      <img src={m.userImage} alt="User Upload" className="w-full h-auto" />
                    </div>
                  )}
                  <div className={`rounded-2xl p-4 text-sm leading-relaxed ${
                    m.role === 'user' 
                      ? 'bg-zinc-800 text-zinc-200 rounded-tr-none' 
                      : 'bg-zinc-900/50 border border-zinc-800 text-zinc-300 rounded-tl-none'
                  }`}>
                    <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-headings:text-white prose-headings:font-bold prose-a:text-orange-400 prose-code:text-orange-300">
                      <ReactMarkdown>{m.text}</ReactMarkdown>
                    </div>
                    
                    {m.visual && <VisualRenderer visual={m.visual} />}
                    
                    {m.isGeneratingImage && (
                      <div className="mt-4 p-8 bg-zinc-950/50 border border-zinc-800 border-dashed rounded-xl flex flex-col items-center justify-center gap-3">
                        <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
                        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Generating Illustration...</span>
                      </div>
                    )}
                    
                    {m.image && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="mt-4 rounded-xl overflow-hidden border border-zinc-800 shadow-2xl"
                      >
                        <img 
                          src={m.image} 
                          alt="AI Generated Illustration" 
                          className="w-full h-auto object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="bg-zinc-950 p-2 flex items-center gap-2 border-t border-zinc-800">
                          <ImageIcon className="w-3 h-3 text-zinc-500" />
                          <span className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest">AI Generated Technical Illustration</span>
                        </div>
                      </motion.div>
                    )}
                  </div>
                  <span className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest px-1">
                    {m.role === 'user' ? 'User' : 'InDesign Expert'}
                  </span>
                </div>
              </motion.div>
            ))}
            
            {loading && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-4"
              >
                <div className="w-8 h-8 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-orange-500" />
                </div>
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl rounded-tl-none p-4 flex gap-1.5 items-center">
                  <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce" />
                  <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="p-6 bg-zinc-950 border-t border-zinc-800">
          <div className="max-w-3xl mx-auto space-y-4">
            <AnimatePresence>
              {selectedFile && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="relative inline-block"
                >
                  <img src={selectedFile} alt="Preview" className="w-20 h-20 object-cover rounded-xl border border-orange-500/50" />
                  <button 
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-zinc-800 border border-zinc-700 rounded-full flex items-center justify-center text-zinc-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative flex items-center gap-2">
              <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*,application/pdf"
                className="hidden"
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white hover:border-zinc-700 transition-all"
                title="Upload Image or PDF"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
              
              <div className="relative flex-1">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask about Paragraph Styles, Table Grids, or request an illustration..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 pl-6 pr-16 text-sm text-white outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 transition-all placeholder:text-zinc-600 shadow-inner"
                />
                <button 
                  onClick={handleSend}
                  disabled={loading || (!input.trim() && !selectedFile)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-orange-500 text-zinc-950 rounded-xl hover:bg-orange-400 transition-all disabled:opacity-50 disabled:grayscale shadow-lg active:scale-95"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
          <p className="text-center text-[9px] text-zinc-600 mt-4 uppercase tracking-[0.2em] font-mono">
            Adobe InDesign Production Expert System v2.0
          </p>
        </div>
      </main>
    </div>
  );
}
