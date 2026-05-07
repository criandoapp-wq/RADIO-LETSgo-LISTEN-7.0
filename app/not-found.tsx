import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
      <h2 className="text-4xl font-black text-red-600 mb-4 tracking-tighter uppercase">404</h2>
      <p className="text-slate-400 mb-8 italic">Página não encontrada!</p>
      <Link 
        href="/" 
        className="bg-red-600 px-8 py-3 rounded-2xl font-bold hover:bg-red-700 transition-all active:scale-95"
      >
        Voltar para a Rádio
      </Link>
    </div>
  );
}
