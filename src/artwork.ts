// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// Geometry of the vector drawing assets/kettle.svg in its viewBox units; the
// overlay uses the same viewBox, so it scales with the drawing.

import kettleImage from "../assets/kettle.svg";

/*! Kettle artwork by Oleksiy Antonov, CC BY 4.0: https://creativecommons.org/licenses/by/4.0/ */
export const KETTLE_IMAGE: string = kettleImage;

export const VIEW_BOX = { width: 960, height: 1160 } as const;

// Inner glass of the water window, the drawing's "window-clip" path.
export const WINDOW_PATH =
  "M320 864 C311 749 321 558 359 412 C368 379 434 379 443 412 C481 558 491 749 482 864 " +
  "Q481 884 461 888 Q401 898 341 888 Q321 884 320 864Z";

// Bounding box of WINDOW_PATH.
export const WINDOW = { top: 387, bottom: 893, left: 316, right: 486 } as const;

// Scale marks (0.5 l, 1.0 l, 1.7 l MAX) at the same relative heights of the
// window as printed on the real kettle; the card draws them over the water.
export const WATER_SCALE = {
  low: { ml: 500, y: 831 },
  middle: { ml: 1000, y: 692 },
  high: { ml: 1700, y: 484 },
} as const;
