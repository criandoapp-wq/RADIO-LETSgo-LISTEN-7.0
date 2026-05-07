'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, ShoppingBag, DollarSign, Send, Megaphone, Camera, ExternalLink } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import Image from 'next/image';

// --- Types ---
interface Message {
  id: number;
  nome: string;
  mensagem: string;
  created_at: string;
}

interface UserData {
  nome: string;
  apelido: string;
  email: string;
  foto?: string;
}

export default function Home() {
  const [userData, setUserData] = useState<UserData | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cadastrado');
      if (saved === 'true') {
        return {
          nome: localStorage.getItem('nome') || '',
          apelido: localStorage.getItem('apelido') || '',
          email: localStorage.getItem('email') || '',
          foto: localStorage.getItem('foto') || undefined,
        };
      }
    }
    return null;
  });
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [adminText, setAdminText] = useState('');
  const [musicTitle, setMusicTitle] = useState('Rádio Ao Vivo');
  const [showModal, setShowModal] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cadastrado') !== 'true';
    }
    return false;
  });
  const audioRef = useRef<HTMLAudioElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- Functions ---
  const fetchMessages = async () => {
    const { data } = await supabase
      .from('chat')
      .select('*')
      .order('id', { ascending: true })
      .limit(50);
    
    if (data) setMessages(data);
  };

  const getMetadata = async () => {
    try {
      const response = await fetch(
        "https://api.allorigins.win/raw?url=https://zenoplay.zenomedia.com/api/zenofm/nowplaying/8sqw9xpbufvtv",
        { cache: 'no-store' }
      );
      if (!response.ok) return;
      const data = await response.json();
      if (data && data.title && data.title !== musicTitle) {
        setMusicTitle(data.title);
        updateMediaSession(data.title);
      }
    } catch {
      // Falha silenciosa para evitar erro no console do usuário
    }
  };

  const updateMediaSession = (title: string) => {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: "Let's Go Listen",
        artist: title,
        album: 'Rádio Ao Vivo',
        artwork: [
          { src: 'https://i.ibb.co/pr13KNpp/locutor-js.jpg', sizes: '512x512', type: 'image/jpeg' },
        ],
      });
    }
  };

  const handleAudioError = () => {
    console.log("Erro no áudio, tentando reconectar...");
    if (audioRef.current) {
      const currentSrc = audioRef.current.src;
      audioRef.current.src = "";
      audioRef.current.src = currentSrc;
      audioRef.current.load();
      audioRef.current.play().catch(() => {});
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const notifyUser = (msg: Message) => {
    if (typeof window !== 'undefined' && typeof Notification !== 'undefined' && Notification.permission === 'granted' && typeof document !== 'undefined' && document.hidden) {
      new Notification("Let's Go Listen", {
        body: `${msg.nome}: ${msg.mensagem}`,
        icon: 'https://i.ibb.co/pr13KNpp/locutor-js.jpg',
      });
    }
  };

  // --- Effects ---
  useEffect(() => {
    // Load initial messages
    fetchMessages();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('chat-room')
      .on(
        'postgres_changes' as any,
        { event: 'INSERT', schema: 'public', table: 'chat' },
        (payload: any) => {
          const newMessage = payload.new as Message;
          setMessages((prev) => [...prev, newMessage]);
          notifyUser(newMessage);
        }
      )
      .subscribe();

    // Fetch metadata periodically
    const metadataInterval = setInterval(getMetadata, 15000);
    getMetadata();

    // Media Session API for background control
    updateMediaSession(musicTitle);

    const audioNode = audioRef.current;
    if (audioNode) {
      audioNode.addEventListener('error', handleAudioError);
    }

    return () => {
      channel.unsubscribe();
      clearInterval(metadataInterval);
      if (audioNode) {
        audioNode.removeEventListener('error', handleAudioError);
      }
    };
  }, [musicTitle]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!inputText.trim()) return;
    const nome = userData?.nome || 'Visitante';
    const { error } = await supabase.from('chat').insert([{ nome, mensagem: inputText }]);
    if (!error) setInputText('');
  };

  const sendAdminMessage = async () => {
    if (!adminText.trim()) return;
    await supabase.from('chat').insert([{ nome: '📢 ADMIN', mensagem: adminText }]);
    setAdminText('');
  };

  const saveRegistration = async (data: UserData) => {
    localStorage.setItem('nome', data.nome);
    localStorage.setItem('apelido', data.apelido);
    localStorage.setItem('email', data.email);
    if (data.foto) localStorage.setItem('foto', data.foto);
    localStorage.setItem('cadastrado', 'true');
    setUserData(data);
    setShowModal(false);
    
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      Notification.requestPermission();
    }

    // Opcional: Salvar no Supabase se as chaves estiverem configuradas
    try {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder')) {
        await supabase.from('users_registry').insert([{
          nome: data.nome,
          apelido: data.apelido,
          email: data.email,
          foto: data.foto
        }]);
      }
    } catch (e) {
      console.warn('Falha ao sincronizar registro com Supabase:', e);
    }
  };

  const openLink = (url: string) => {
      window.open(url, "_blank");
  };

  return (
    <main className="min-h-screen flex flex-col items-center p-6 max-w-lg mx-auto pb-10 bg-black">
      {/* Header */}
      <header className="w-full flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center font-bold text-white shadow-lg overflow-hidden">
            <span className="text-xl">LG</span>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter text-white uppercase leading-none">Let&apos;s Go Listen</h1>
            <p className="text-[10px] text-red-500 uppercase tracking-widest font-black">A rádio que não para!</p>
          </div>
        </div>
        
        <motion.div 
          animate={{ opacity: [1, 0.4, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="bg-red-500/10 border border-red-500/30 px-3 py-1.5 rounded-full flex items-center gap-2"
        >
          <div className="w-1.5 h-1.5 bg-red-500 rounded-full"></div>
          <span className="text-red-500 text-[10px] font-black uppercase tracking-tighter">Ao Vivo</span>
        </motion.div>
      </header>

      {/* Rotating Circle Section */}
      <div className="relative mt-4 flex flex-col items-center">
        <div className="relative group">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            className="w-64 h-64 rounded-full border-4 border-slate-800 vinyl-record flex items-center justify-center overflow-hidden"
          >
            <div className="w-full h-full relative p-12">
              <div className="w-full h-full rounded-full bg-slate-900 border-2 border-slate-800 flex items-center justify-center overflow-hidden relative">
                <Image 
                  src="https://i.ibb.co/pr13KNpp/locutor-js.jpg" 
                  alt="Locutor"
                  fill
                  className="object-cover opacity-80"
                  priority
                  referrerPolicy="no-referrer"
                />
                {/* Center hole effect */}
                <div className="absolute w-4 h-4 bg-slate-950 rounded-full border border-slate-800 z-10 shadow-inner"></div>
              </div>
            </div>
          </motion.div>
          {/* Bitrate indicator */}
          <div className="absolute -bottom-2 -right-2 bg-red-600 text-white px-2 py-1 rounded-md text-[9px] font-black shadow-lg">
            320 KBPS
          </div>
        </div>
      </div>

      <div className="text-center mt-6 w-full">
        <h2 className="text-2xl font-bold text-white tracking-tight truncate px-4">{musicTitle}</h2>
        <p className="text-slate-500 text-xs mt-1 italic">Transmitindo agora...</p>
      </div>

      {/* Player Section */}
      <div className="w-full glass-card rounded-[2.5rem] p-6 mt-8 shadow-2xl neon-glow-red">
        <audio 
          ref={audioRef}
          controls 
          autoPlay 
          className="w-full h-10 accent-red-600 opacity-90"
        >
          <source src="https://stream.zeno.fm/8sqw9xpbufvtv" type="audio/mpeg" />
          Seu navegador não suporta áudio.
        </audio>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3 w-full mt-8">
        <button 
          onClick={() => openLink('https://wa.me/message/3IQTUCLVUNOEF1')}
          className="bg-[#25D366] hover:brightness-110 text-white p-3 rounded-2xl flex items-center gap-3 transition-all active:scale-95 shadow-lg shadow-green-900/20"
        >
          <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
            <MessageCircle size={18} />
          </div>
          <span className="text-xs font-bold uppercase tracking-wide">WhatsApp</span>
        </button>
        <button 
          onClick={() => openLink('https://vt.tiktok.com/ZS9NkbfKDPhbw-AyMQH/')}
          className="bg-black hover:bg-slate-900 border border-slate-800 text-white p-3 rounded-2xl flex items-center gap-3 transition-all active:scale-95 shadow-lg"
        >
          <div className="w-8 h-8 bg-slate-800 rounded-lg flex items-center justify-center">
            <ShoppingBag size={18} />
          </div>
          <span className="text-xs font-bold uppercase tracking-wide">TikTok Shop</span>
        </button>
        <button 
          onClick={() => openLink('https://meli.la/1gjezpb')}
          className="bg-[#FFE600] hover:brightness-110 text-slate-900 p-3 rounded-2xl flex items-center gap-3 transition-all active:scale-95 shadow-lg shadow-yellow-900/20"
        >
          <div className="w-8 h-8 bg-black/10 rounded-lg flex items-center justify-center">
            <ExternalLink size={18} />
          </div>
          <span className="text-xs font-bold uppercase tracking-wide">Shop</span>
        </button>
        <button 
          onClick={() => openLink('https://link.mercadopago.com.br/sacrahpulsar')}
          className="bg-red-600 hover:bg-red-700 text-white p-3 rounded-2xl flex items-center gap-3 transition-all active:scale-95 shadow-lg shadow-red-900/20"
        >
          <div className="w-8 h-8 bg-black/10 rounded-lg flex items-center justify-center">
            <DollarSign size={18} />
          </div>
          <span className="text-xs font-bold uppercase tracking-wide">Apoiar</span>
        </button>
      </div>

      {/* Chat Section */}
      <div className="w-full glass-card rounded-[2.5rem] p-6 mt-10 shadow-2xl flex flex-col h-[500px]">
        <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
          <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 2, repeat: Infinity }}>
            <MessageCircle size={16} className="text-red-500" />
          </motion.div>
          Chat Ao Vivo
        </h3>
        
        <div className="flex-1 overflow-y-auto space-y-4 mb-6 pr-2 custom-scrollbar">
          {messages.map((msg) => (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              key={msg.id} 
              className="space-y-1"
            >
              <p className={`text-[10px] font-black uppercase flex items-center gap-1 ${msg.nome === '📢 ADMIN' ? 'text-red-500' : 'text-red-400'}`}>
                {msg.nome}
              </p>
              <div className={`p-4 rounded-tr-2xl rounded-br-2xl rounded-bl-2xl bg-zinc-900/60 border border-zinc-800/50 ${msg.nome === '📢 ADMIN' ? 'bg-red-900/20 border-red-500/30' : ''}`}>
                <p className="text-xs text-slate-200 leading-relaxed">{msg.mensagem}</p>
              </div>
            </motion.div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="flex gap-2">
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Mande seu recado..."
            className="flex-1 bg-black/80 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-red-600 transition-colors"
          />
          <button 
            onClick={sendMessage}
            className="bg-red-600 px-5 rounded-xl hover:bg-red-700 transition-all active:scale-90 shadow-lg shadow-red-600/20"
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      {/* Admin Panel */}
      <div className="w-full glass-card bg-black/30 rounded-3xl p-5 mt-8 border-dashed border-slate-800">
        <h4 className="flex items-center gap-2 text-slate-500 text-[10px] font-black uppercase tracking-widest mb-4">
          <Megaphone size={14} className="text-red-500" /> Acesso Administrador
        </h4>
        <div className="flex flex-col gap-2">
          <textarea 
            value={adminText}
            onChange={(e) => setAdminText(e.target.value)}
            placeholder="Mensagem global..."
            className="bg-black border border-slate-800 rounded-xl p-4 h-24 text-xs focus:outline-none focus:border-red-600 transition-colors resize-none"
          />
          <button 
            onClick={sendAdminMessage}
            className="bg-slate-100 text-slate-900 font-black text-xs py-3 rounded-xl hover:bg-white transition-all active:scale-95 uppercase"
          >
            Enviar Aviso Global
          </button>
        </div>
      </div>

      {/* Registration Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-black border border-zinc-800 p-8 rounded-[2.5rem] w-full max-w-md shadow-2xl"
            >
              <div className="text-center mb-8">
                 <div className="w-20 h-20 bg-red-600 rounded-full mx-auto mb-4 flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.4)]">
                   <Camera size={32} />
                 </div>
                 <h2 className="text-2xl font-bold">Bem-vindo à Rádio!</h2>
                 <p className="text-zinc-400 text-sm mt-1">Faça seu cadastro para começar a ouvir.</p>
              </div>

              <RegistrationForm onSave={saveRegistration} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}

function RegistrationForm({ onSave }: { onSave: (data: UserData) => void }) {
  const [nome, setNome] = useState('');
  const [apelido, setApelido] = useState('');
  const [email, setEmail] = useState('');
  const [foto, setFoto] = useState<string | null>(null);

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome || !email) return;
    onSave({ nome, apelido, email, foto: foto || undefined });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-col items-center mb-6">
        <label className="cursor-pointer relative group">
          <div className="w-24 h-24 rounded-full border-2 border-dashed border-zinc-800 overflow-hidden flex items-center justify-center bg-black group-hover:border-red-600 transition-colors relative">
            {foto ? (
              <Image 
                src={foto} 
                alt="Preview" 
                fill 
                unoptimized
                className="object-cover" 
              />
            ) : (
              <Camera className="text-zinc-600" />
            )}
          </div>
          <input 
            type="file" 
            accept="image/*" 
            capture="environment"
            onChange={handleImage} 
            className="hidden" 
          />
          <div className="absolute -bottom-1 -right-1 bg-red-600 p-2 rounded-full border-4 border-black">
            <Camera size={14} />
          </div>
        </label>
        <span className="text-[10px] text-zinc-500 mt-2 font-black uppercase tracking-widest">Adicionar Foto</span>
      </div>

      <input 
        required
        type="text" 
        placeholder="Seu nome" 
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        className="w-full bg-black border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-600 focus:outline-none focus:border-red-600 transition-colors" 
      />
      <input 
        type="text" 
        placeholder="Apelido (ex: @joao)" 
        value={apelido}
        onChange={(e) => setApelido(e.target.value)}
        className="w-full bg-black border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-600 focus:outline-none focus:border-red-600 transition-colors" 
      />
      <input 
        required
        type="email" 
        placeholder="Email" 
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full bg-black border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-600 focus:outline-none focus:border-red-600 transition-colors" 
      />

      <button 
        type="submit"
        className="w-full bg-red-600 text-white font-bold py-4 rounded-2xl mt-4 hover:bg-red-700 transition-all active:scale-95 shadow-lg shadow-red-600/20"
      >
        Salvar Cadastro
      </button>
    </form>
  );
}
