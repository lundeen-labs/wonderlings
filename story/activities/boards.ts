/**
 * Every board an activity is played on: the 14 boards that already play, and the 15 new
 * boards it asks for (the brief's "New boards, 15"). Each records the `Activity["type"]` it plays as today,
 * or null until the step that builds it. The words are the brief's; the ids are stable.
 */

import type { Activity } from "../../core/types";
import type { BoardUse, LandSubject } from "./types";

export const BOARD_IDS = [
  "ten_frame",
  "number_path",
  "quick_look",
  "compare",
  "sorting_baskets",
  "number_bond",
  "make_ten",
  "tens_and_ones",
  "number_line",
  "seesaw",
  "number_pad",
  "pattern_strip",
  "picture_story",
  "add_three",
  "area_grid",
  "fraction_bars",
  "place_value_columns",
  "graph_board",
  "clock_ruler_scale",
  "shape_angle_board",
  "map_grid",
  "ice_cube_stack",
  "place_it_scene",
  "sound_board",
  "word_tiles",
  "story_page",
  "test_bench",
  "sort_link_cards",
  "map_layers",
] as const;
export type BoardId = (typeof BOARD_IDS)[number];

export interface Board {
  /** The board's name in the brief's words. */
  words: string;
  subject: LandSubject;
  /** One of the 15 new boards (`*` in the table). */
  isNew: boolean;
  /** The activity kind it plays as today, or null while it is not built. */
  plays: Activity["type"] | null;
  /** The ways one board is used, when the table names more than one. */
  modes?: readonly string[];
  /** What the brief says the board still needs, beyond the board itself. */
  needs?: string;
}

const built = (words: string, plays: Activity["type"], modes?: readonly string[]): Board => ({
  words,
  subject: "math",
  isNew: false,
  plays,
  ...(modes ? { modes } : {}),
});

const added = (words: string, subject: LandSubject, modes?: readonly string[], needs?: string): Board => ({
  words,
  subject,
  isNew: true,
  plays: null,
  ...(modes ? { modes } : {}),
  ...(needs ? { needs } : {}),
});

export const BOARDS: Readonly<Record<BoardId, Board>> = {
  ten_frame: built("Ten-frame", "ten_frame_build"),
  number_path: built("Number path", "number_path"),
  quick_look: built("Quick look", "quick_look"),
  compare: built("Compare", "compare_quantity"),
  sorting_baskets: built("Sorting baskets", "sort_bins"),
  number_bond: built("Number bond", "number_bond"),
  make_ten: built("Make ten", "make_ten"),
  tens_and_ones: built("Tens and ones", "base_ten_compose"),
  number_line: built("Number line", "number_line_jump"),
  seesaw: built("Seesaw", "balance_equation", ["weight"]), // weight: "Seesaw scale", not built yet
  number_pad: built("Number pad", "fact_recall", ["brackets"]), // brackets: "Number pad with brackets", not built yet
  pattern_strip: built("Pattern strip", "pattern_strip"),
  picture_story: built("Picture story", "bar_model"),
  add_three: built("Add three", "add_three"),
  area_grid: added("Area grid", "math"),
  fraction_bars: added("Fraction bars and fraction line", "math", ["line"]), // bars are the board as it opens; line: "Fraction line"
  place_value_columns: added("Place-value columns with a number pad for big numbers", "math"),
  graph_board: added("Graph board", "math"),
  clock_ruler_scale: added("Clock, ruler and scale", "math"), // the table names the three tools together; which one a row uses is chosen when the board is built
  shape_angle_board: added("Shape and angle board", "math"),
  map_grid: added("Map grid", "math"),
  ice_cube_stack: added("Ice-cube stack", "math"),
  place_it_scene: added("Place-it scene", "math"),
  sound_board: added("Sound board", "reading"),
  word_tiles: added("Word tiles", "reading", undefined, "a letter-tracing mode"),
  story_page: added("Story page", "reading", undefined, "pieces the child can move"),
  test_bench: added("Test bench", "science", undefined, "a slow replay"),
  sort_link_cards: added("Sort-and-link cards", "science"),
  map_layers: added("Map and layers", "science"),
};

/**
 * The table's board words (lower case, without the `*` mark) and the board each one means. "Clock, ruler and
 * scale" is one board, so a reader matches it before splitting the field on commas.
 */
export const BOARD_NAMES: Readonly<Record<string, BoardUse>> = {
  "ten-frame": { board: "ten_frame" },
  "number path": { board: "number_path" },
  "quick look": { board: "quick_look" },
  compare: { board: "compare" },
  "sorting baskets": { board: "sorting_baskets" },
  "number bond": { board: "number_bond" },
  "make ten": { board: "make_ten" },
  "tens and ones": { board: "tens_and_ones" },
  "number line": { board: "number_line" },
  seesaw: { board: "seesaw" },
  "seesaw scale": { board: "seesaw", mode: "weight" },
  "number pad": { board: "number_pad" },
  "number pad with brackets": { board: "number_pad", mode: "brackets" },
  "pattern strip": { board: "pattern_strip" },
  "picture story": { board: "picture_story" },
  "add three": { board: "add_three" },
  "area grid": { board: "area_grid" },
  "fraction bars": { board: "fraction_bars" },
  "fraction line": { board: "fraction_bars", mode: "line" },
  "place-value columns": { board: "place_value_columns" },
  "graph board": { board: "graph_board" },
  "clock, ruler and scale": { board: "clock_ruler_scale" },
  "shape and angle board": { board: "shape_angle_board" },
  "map grid": { board: "map_grid" },
  "ice-cube stack": { board: "ice_cube_stack" },
  "place-it scene": { board: "place_it_scene" },
  "sound board": { board: "sound_board" },
  "word tiles": { board: "word_tiles" },
  "story page": { board: "story_page" },
  "test bench": { board: "test_bench" },
  "sort-and-link cards": { board: "sort_link_cards" },
  "map and layers": { board: "map_layers" },
};
