import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { Flo } from '../components/ui/Flo.jsx';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Page Not Found · FlowForge';
  }, []);

  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center bg-cream px-6 py-16 text-center">
      <Flo size={136} mood="worried" follow />
      <h1 className="t-display-lg mt-6 text-ink">Lost the plot.</h1>
      <p className="t-lead mt-3 max-w-[460px]">
        That page doesn&apos;t exist. Let&apos;s get you back to something you can finish.
      </p>
      <div className="mt-8">
        <Link to="/workspace/board">
          <Button size="lg">Back to my board</Button>
        </Link>
      </div>
    </main>
  );
}
