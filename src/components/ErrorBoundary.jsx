import { Component } from 'react';

/* If anything throws while rendering, show a plain page with a way out instead of a blank screen. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(err) {
    document.documentElement.classList.remove('is-loading');
    // eslint-disable-next-line no-console
    console.error(err);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="crash" role="alert">
        <p className="crash-k">One Call</p>
        <h1 className="crash-h">This page hit a snag.</h1>
        <p className="crash-p">
          The animated version did not load on this device. The light version has the same loss calculator, without the animation.
        </p>
        <p className="crash-a">
          <a className="crash-b" href="./lite/">Open the light version</a>
          <button type="button" className="crash-b crash-g" onClick={() => window.location.reload()}>Try again</button>
        </p>
      </div>
    );
  }
}
