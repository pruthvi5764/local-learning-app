import { Component, type ReactNode } from 'react';

type Props = {
    children: ReactNode;
};

type State = {
    hasError: boolean;
};

export class AppErrorBoundary extends Component<Props, State> {
    state: State = {
        hasError: false,
    };

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidCatch(error: unknown) {
        console.error('Unhandled app error:', error);
    }

    private handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
                    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                        <h1 className="mb-2 text-xl font-bold">Something went wrong</h1>
                        <p className="mb-4 text-sm text-slate-300">
                            The app hit an unexpected issue. Reload to recover.
                        </p>
                        <button
                            type="button"
                            onClick={this.handleReload}
                            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                        >
                            Reload app
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
