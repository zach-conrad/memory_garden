/**
 * Provides the dialog used to display individual memories.
 *
 * This module contains the {@link MemoryView} component, which presents the
 * details of a selected memory, including its title, author, planting date,
 * privacy status, optional image, and story.
 *
 * @packageDocumentation
*/

import { motion } from "framer-motion";
import type { Memory } from "../types/memory";

/**
 * Properties accepted by the {@link MemoryView} component.
 */

export interface MemoryViewProps {
  memory: Memory;
  onClose: () => void;
}

/**
 * Displays the contents of a selected memory.
 *
 * The component presents the complete details of a memory in a modal dialog,
 * including its title, author, planting date, privacy status, optional
 * attached image, and story. Selecting the close button or clicking outside
 * the dialog invokes the supplied close callback and returns the user to the
 * garden.
 *
 * Animated transitions are provided using Framer Motion.
 *
 * @param props - The properties used to display the selected memory.
 * @param props.memory - The memory whose information is displayed.
 * @param props.onClose - Callback invoked when the dialog is closed.
 * @returns An animated modal dialog displaying the selected memory.
*/

export function MemoryView({ memory, onClose }: MemoryViewProps) {
  const planted = new Date(memory.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="panel-backdrop" onClick={onClose} onPointerDown={(e) => e.stopPropagation()}>
      <motion.div
        className="panel"
        role="dialog"
        aria-modal="true"
        aria-label={memory.title}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        <h2>{memory.title}</h2>
        <p className="panel__meta">
          Planted by {memory.author} · {planted} ·{" "}
          <span className={`privacy-badge${memory.isShared ? "" : " privacy-badge--private"}`}>
            {memory.isShared ? "🌍 Shared" : "🔒 Private"}
          </span>
        </p>
        {typeof memory.image === "string" && memory.image && (
          <img
            className="panel__image"
            src={memory.image}
            alt={`Attached to ${memory.title}`}
          />
        )}
        <p className="panel__body">{memory.body}</p>
        <div className="panel__actions">
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Back to the garden
          </button>
        </div>
      </motion.div>
    </div>
  );
}
