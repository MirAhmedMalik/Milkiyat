import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error(error); }
  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-[60vh] grid place-items-center p-6 text-center">
        <div>
          <h1 className="text-3xl font-extrabold">This page hit a problem</h1>
          <p className="text-muted mt-2 mb-6">Reload it to try again. Your data is safe.</p>
          <button type="button" onClick={() => window.location.reload()} className="h-11 px-6 rounded-btn bg-brand text-brand-ink font-semibold">Reload page</button>
        </div>
      </div>
    );
  }
}
