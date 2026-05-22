import { User } from '../types.ts';
import { motion, AnimatePresence } from 'motion/react';
import { useEffect, useState, useCallback } from 'react';

interface RemoteCursorsProps {
  users: Record<string, User>;
  me: User;
}

export default function RemoteCursors({ users, me }: RemoteCursorsProps) {
  const [positions, setPositions] = useState<Record<string, { x: number; y: number; lh: number }>>({});

  const updatePositions = useCallback(() => {
    const editorContainer = document.querySelector('#editor-container');
    const cmContent = document.querySelector('.cm-content');
    if (!editorContainer || !cmContent) return;

    const contRect = editorContainer.getBoundingClientRect();
    const newPositions: Record<string, { x: number; y: number; lh: number }> = {};

    Object.entries(users).forEach(([uid, u]) => {
      if (uid === me.uid || !u.cursorPos) return;

      // This is a bit tricky with CodeMirror 6 because it doesn't give coords for lines that aren't rendered.
      // But we can approximate or use internal API if available.
      // @uiw/react-codemirror doesn't expose the view easily without a ref.
      // For now, let's assume we can find the element if it's in the DOM.
      
      // Since I don't have easy access to the View instance here, I'll pass down a ref or use a simpler approach.
      // Actually, let's just make sure the Editor component emits world coordinates or we calculate them here if we had the view.
      
      // Refined strategy: The Editor component should probably calculate the coords and emit them periodically or on scroll.
    });

  }, [users, me.uid]);

  // For this demo, let's just render them as simple absolute elements if we can.
  // Given the complexity of CM6 cursor positioning from outside, I'll update the Editor component to handle this instead.
  
  return null; // I'll move this logic into Editor.tsx or similar.
}
