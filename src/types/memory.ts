/**
 * Defines memory-related types and shared garden dimensions.
 *
 * Contains the data models used to represent stored memories, new memory
 * submissions, and the shared garden dimensions used throughout the Memory
 * Gardens application.
 *
 * @packageDocumentation
*/

/**
 * Represents a memory planted within the shared garden.
 *
 * Each memory stores its content, location, visibility, and optional image.
 * The `x` and `y` coordinates represent positions within the garden's world
 * space rather than screen pixels.
 */

export interface Memory {
  id: string;
  title: string;
  body: string;
  author: string;
  /** World x coordinate (0 .. WORLD_WIDTH). */
  x: number;
  /** World y coordinate (0 .. WORLD_HEIGHT). */
  y: number;
  createdAt: string; // ISO timestamp
  image?: File | string | null; //handle image file

  /** When true, every gardener can see this memory; when false, only its owner can. */
  isShared: boolean;
}

/** Fields a user supplies when planting; everything else is derived. */
export type NewMemory = Omit<Memory, "id" | "createdAt">;

export const WORLD_WIDTH = 4000;
export const WORLD_HEIGHT = 3000;
