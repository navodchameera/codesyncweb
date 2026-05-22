import { useState, useEffect, useCallback, useMemo } from 'react';
import { io, Socket } from 'socket.io-client';
import { User, Tool, Stroke, Point } from './types.ts';
import JoinScreen from './components/JoinScreen.tsx';
import Toolbar from './components/Toolbar.tsx';
import Editor from './components/Editor.tsx';
import Sidebar from './components/Sidebar.tsx';
import Canvas from './components/Canvas.tsx';
import RemoteCursors from './components/RemoteCursors.tsx';
import Toasts from './components/Toasts.tsx';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = sessionStorage.getItem('cs_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [roomId] = useState(() => {
    const path = window.location.pathname.replace(/^\/+/, '');
    const id = path || Math.random().toString(36).slice(2, 8);
    if (!path) window.history.replaceState({}, '', `/${id}`);
    return id;
  });

  const [socket, setSocket] = useState<Socket | null>(null);
  const [doc, setDoc] = useState('');
  const [lang, setLang] = useState('javascript');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [users, setUsers] = useState<Record<string, User>>({});
  const [tool, setTool] = useState<Tool>('text');
  const [isDark, setIsDark] = useState(true);
  const [toasts, setToasts] = useState<{ id: string; msg: string; color: string }[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [remoteLasers, setRemoteLasers] = useState<Record<string, Point[]>>({});

  const addToast = useCallback((msg: string, color: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, msg, color }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  useEffect(() => {
    if (!user) return;

    const newSocket = io();
    setSocket(newSocket);

    newSocket.emit('join-room', { roomId, user });

    newSocket.on('init-state', ({ doc, lang, strokes, users }) => {
      setDoc(doc);
      setLang(lang);
      setStrokes(strokes);
      setUsers(users);
    });

    newSocket.on('user-joined', (newUser: User) => {
      setUsers((prev) => ({ ...prev, [newUser.uid]: newUser }));
      addToast(`${newUser.name} joined`, newUser.color);
    });

    newSocket.on('user-left', (uid: string) => {
      setUsers((prev) => {
        const next = { ...prev };
        if (next[uid]) {
          addToast(`${next[uid].name} left`, next[uid].color);
          delete next[uid];
        }
        return next;
      });
    });

    newSocket.on('doc-update', (newDoc: string) => {
      setDoc(newDoc);
    });

    newSocket.on('lang-change', (newLang: string) => {
      setLang(newLang);
    });

    newSocket.on('cursor-move', ({ uid, pos }) => {
      setUsers((prev) => ({
        ...prev,
        [uid]: { ...prev[uid], cursorPos: pos },
      }));
    });

    newSocket.on('typing-status', ({ uid, isTyping }) => {
      setUsers((prev) => ({
        ...prev,
        [uid]: { ...prev[uid], isTyping },
      }));
    });

    newSocket.on('new-stroke', (stroke: Stroke) => {
      setStrokes((prev) => [...prev, stroke]);
    });

    newSocket.on('erase', (pos: Point) => {
      const R = 22;
      setStrokes((prev) => prev.filter(s => {
        for (let i = 0; i < s.pts.length - 1; i++) {
          if (distToSegment(pos, s.pts[i], s.pts[i+1]) < R) return false;
        }
        // Also check points if it's a single point stroke or for safety
        return !s.pts.some(pt => Math.hypot(pt.x - pos.x, pt.y - pos.y) < R);
      }));
    });

    newSocket.on('laser-update', ({ uid, pts }) => {
      setRemoteLasers((prev) => ({ ...prev, [uid]: pts }));
    });

    return () => {
      newSocket.disconnect();
    };
  }, [user, roomId, addToast]);

  const handleJoin = (userData: { name: string; nick: string; color: string }) => {
    const newUser = { uid: Math.random().toString(36).slice(2, 10), ...userData };
    setUser(newUser);
    sessionStorage.setItem('cs_user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    sessionStorage.removeItem('cs_user');
    window.location.reload();
  };

  if (!user) {
    return <JoinScreen onJoin={handleJoin} roomId={roomId} />;
  }

  return (
    <div className={`flex flex-col h-screen overflow-hidden ${!isDark ? 'light' : ''}`}>
      <Toolbar
        tool={tool}
        setTool={setTool}
        lang={lang}
        setLang={(l) => {
          setLang(l);
          socket?.emit('lang-change', l);
        }}
        isDark={isDark}
        setIsDark={setIsDark}
        userCount={Object.keys(users).length}
        onLogout={handleLogout}
        addToast={addToast}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 relative flex flex-col overflow-hidden">
          <div className="flex-1 relative overflow-hidden" id="editor-container">
            <Editor
              value={doc}
              onChange={(val) => {
                setDoc(val);
                socket?.emit('doc-update', val);
              }}
              onCursorActivity={(pos) => {
                socket?.emit('cursor-move', pos);
              }}
              onTyping={(isTyping) => {
                socket?.emit('typing-status', isTyping);
              }}
              lang={lang}
              isDark={isDark}
              users={users}
              me={user}
            />
            
            <Canvas
              tool={tool}
              color={user.color}
              strokes={strokes}
              onNewStroke={(stroke) => {
                setStrokes((prev) => [...prev, stroke]);
                socket?.emit('new-stroke', stroke);
              }}
              onErase={(pos) => {
                const R = 22;
                setStrokes((prev) => prev.filter(s => {
                  for (let i = 0; i < s.pts.length - 1; i++) {
                    if (distToSegment(pos, s.pts[i], s.pts[i+1]) < R) return false;
                  }
                  return !s.pts.some(pt => Math.hypot(pt.x - pos.x, pt.y - pos.y) < R);
                }));
                socket?.emit('erase', pos);
              }}
              onLaserUpdate={(pts) => {
                socket?.emit('laser-update', pts);
              }}
              remoteLasers={remoteLasers}
            />

            <RemoteCursors users={users} me={user} />
          </div>
        </main>

        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 196, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="overflow-hidden border-l border-[var(--b0)]"
            >
              <Sidebar users={users} onLogout={handleLogout} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Toasts toasts={toasts} />
    </div>
  );
}

function distToSegment(p: Point, v: Point, w: Point) {
  const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
}
