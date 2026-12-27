import { useLayoutEffect, useRef } from 'react';
import Atmosphere from './components/Atmosphere.jsx';
import Login from './components/Login.jsx';
import Diary from './components/Diary.jsx';
import { useDiary } from './useDiary.js';
import { flip, watchLayout } from './lib/flip.js';

export default function App() {
  const diary = useDiary();
  const book = useRef(null);

  // Erst wenn der neue Inhalt steht, wird geblättert (dann stimmen die Maße).
  useLayoutEffect(() => { if (diary.leaf) flip(book.current); }, [diary.leaf]);
  useLayoutEffect(watchLayout, []);

  return (
    <>
      <Atmosphere />
      <main>
        <header>
          <h1>T. M. Riddle</h1>
          <p>Ein Tagebuch, das zurückschreibt</p>
        </header>
        <div className="book" ref={book}>
          <Login diary={diary} />
          <Diary diary={diary} />
        </div>
        <footer>Inoffizielles, nicht kommerzielles Fanprojekt, nicht mit den Rechteinhabern verbunden.</footer>
      </main>
    </>
  );
}
