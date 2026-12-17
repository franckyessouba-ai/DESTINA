import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  render() {
    if (this.state.hasError) {
      let readable = 'Une erreur technique a interrompu l’affichage. Vous pouvez recharger l’application.';
      if (this.state.message.toLowerCase().includes('quota')) {
        readable = 'Le quota quotidien de base de données est momentanément atteint. Il sera réinitialisé demain.';
      }
      return (
        <div className="min-h-screen bg-[#0A1633] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50]/70 p-8 text-center backdrop-blur-md">
            <h1 className="font-display text-3xl text-[#D4AF37]">DESTINA</h1>
            <p className="mt-3 text-sm text-[#A9C5DC] leading-relaxed">{readable}</p>
            <button
              onClick={() => {
                const win = window as { __destinaRecover?: (force: boolean) => void };
                if (typeof win.__destinaRecover === 'function') {
                  win.__destinaRecover(true);
                } else {
                  window.location.reload();
                }
              }}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
            >
              Recharger l’application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
