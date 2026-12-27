/**
 * How each board of the activity list is answered, build or pick (step 3, design section 3.8), so a later step
 * cannot add a board without declaring it: the record is total over `BoardId`.
 */

import type { BoardId } from "../story/activities/boards";
import type { AnswerMode } from "./share";

export const BOARD_ANSWER: Readonly<Record<BoardId, AnswerMode>> = {
  ten_frame: "build",
  number_path: "build",
  quick_look: "pick",
  compare: "pick",
  sorting_baskets: "build",
  number_bond: "build",
  make_ten: "build",
  tens_and_ones: "build",
  number_line: "build",
  seesaw: "build",
  number_pad: "build",
  pattern_strip: "build",
  picture_story: "build",
  add_three: "build",
  area_grid: "build",
  fraction_bars: "build",
  place_value_columns: "build",
  graph_board: "build",
  clock_ruler_scale: "build",
  shape_angle_board: "build",
  map_grid: "pick",
  ice_cube_stack: "build",
  place_it_scene: "build",
  sound_board: "pick",
  word_tiles: "build",
  story_page: "pick",
  test_bench: "build",
  sort_link_cards: "build",
  map_layers: "pick",
};
