import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  const PORT = 3000;

  // State management
  const rooms: Record<string, {
    doc: string;
    lang: string;
    strokes: any[];
    users: Record<string, {
      uid: string;
      name: string;
      nick: string;
      color: string;
      cursorPos: any;
      isTyping: boolean;
    }>;
  }> = {};

  io.on("connection", (socket) => {
    let currentRoom = "";
    let currentUid = "";

    socket.on("join-room", ({ roomId, user }) => {
      currentRoom = roomId;
      currentUid = user.uid;
      socket.join(roomId);

      if (!rooms[roomId]) {
        rooms[roomId] = {
          doc: "",
          lang: "javascript",
          strokes: [],
          users: {},
        };
      }

      rooms[roomId].users[user.uid] = {
        ...user,
        cursorPos: null,
        isTyping: false,
      };

      // Send initial state to the new user
      socket.emit("init-state", {
        doc: rooms[roomId].doc,
        lang: rooms[roomId].lang,
        strokes: rooms[roomId].strokes,
        users: rooms[roomId].users,
      });

      // Notify others
      socket.to(roomId).emit("user-joined", rooms[roomId].users[user.uid]);
    });

    socket.on("doc-update", (doc) => {
      if (rooms[currentRoom]) {
        rooms[currentRoom].doc = doc;
        socket.to(currentRoom).emit("doc-update", doc);
      }
    });

    socket.on("cursor-move", (pos) => {
      if (rooms[currentRoom] && rooms[currentRoom].users[currentUid]) {
        rooms[currentRoom].users[currentUid].cursorPos = pos;
        socket.to(currentRoom).emit("cursor-move", { uid: currentUid, pos });
      }
    });

    socket.on("typing-status", (isTyping) => {
      if (rooms[currentRoom] && rooms[currentRoom].users[currentUid]) {
        rooms[currentRoom].users[currentUid].isTyping = isTyping;
        socket.to(currentRoom).emit("typing-status", { uid: currentUid, isTyping });
      }
    });

    socket.on("new-stroke", (stroke) => {
      if (rooms[currentRoom]) {
        rooms[currentRoom].strokes.push(stroke);
        socket.to(currentRoom).emit("new-stroke", stroke);
      }
    });

    socket.on("erase", (pos) => {
      if (rooms[currentRoom]) {
        const R = 22;
        rooms[currentRoom].strokes = rooms[currentRoom].strokes.filter(s => {
          for (let i = 0; i < s.pts.length - 1; i++) {
            if (distToSegment(pos, s.pts[i], s.pts[i+1]) < R) return false;
          }
          return !s.pts.some((pt: any) => Math.hypot(pt.x - pos.x, pt.y - pos.y) < R);
        });
        socket.to(currentRoom).emit("erase", pos);
      }
    });

    socket.on("lang-change", (lang) => {
      if (rooms[currentRoom]) {
        rooms[currentRoom].lang = lang;
        socket.to(currentRoom).emit("lang-change", lang);
      }
    });

    socket.on("laser-update", (pts) => {
      if (rooms[currentRoom]) {
        socket.to(currentRoom).emit("laser-update", { uid: currentUid, pts });
      }
    });

    socket.on("disconnect", () => {
      if (currentRoom && rooms[currentRoom] && rooms[currentRoom].users[currentUid]) {
        delete rooms[currentRoom].users[currentUid];
        io.to(currentRoom).emit("user-left", currentUid);
        
        // Cleanup empty rooms
        if (Object.keys(rooms[currentRoom].users).length === 0) {
          // Keep it for a bit or just delete?
          // delete rooms[currentRoom];
        }
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

function distToSegment(p: any, v: any, w: any) {
  const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
}

startServer();
