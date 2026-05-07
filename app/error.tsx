'use client'

import { useEffect } from 'react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 text-center">
      <h2 className="text-2xl font-black text-red-600 mb-4 tracking-tighter uppercase">Ops! Algo deu errado</h2>
      <p className="text-slate-400 mb-8 italic text-sm max-w-xs">{error.message || 'Erro inesperado na rádio.'}</p>
      <button
        onClick={() => reset()}
        className="bg-red-600 px-8 py-3 rounded-2xl font-bold hover:bg-red-700 transition-all active:scale-95"
      >
        Tentar novamente
      </button>
    </div>
  )
}
