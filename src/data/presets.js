// Built-in architectural presets (coordinates in meters; origin (0,0) is center of lot)

export function getPreset(name) {
  if (name === 'empty') return emptyLotPreset();
  if (name === 'studio') return studioPreset();
  return modernHomePreset();
}

function emptyLotPreset() {
  return {
    name: 'Empty Garden Lot',
    roofColor: '#334155',
    walls: [],
    openings: [],
    floors: [
      { id: 'f_pad', x: -5, z: -4, w: 10, d: 8, material: 'wood', label: 'Main Floor' },
    ],
    items: [
      { id: 'i_t1', type: 'oak_tree', x: -8.5, z: -6.5, rotation: 0.3, scale: 1 },
      { id: 'i_t2', type: 'pine_tree', x: 8.5, z: -7.0, rotation: 0, scale: 1 },
      { id: 'i_b1', type: 'outdoor_bush', x: -7.2, z: 5.5, rotation: 0, scale: 1 },
    ],
  };
}

function studioPreset() {
  const walls = [
    { id: 'w1', x1: -4.5, z1: -3.5, x2: 4.5, z2: -3.5, height: 2.85, thickness: 0.18, color: '#f3f1ec' },
    { id: 'w2', x1: 4.5, z1: -3.5, x2: 4.5, z2: 3.5, height: 2.85, thickness: 0.18, color: '#f3f1ec' },
    { id: 'w3', x1: 4.5, z1: 3.5, x2: -4.5, z2: 3.5, height: 2.85, thickness: 0.18, color: '#f3f1ec' },
    { id: 'w4', x1: -4.5, z1: 3.5, x2: -4.5, z2: -3.5, height: 2.85, thickness: 0.18, color: '#f3f1ec' },
    { id: 'w5', x1: 1.7, z1: -3.5, x2: 1.7, z2: -0.6, height: 2.85, thickness: 0.14, color: '#f3f1ec' },
    { id: 'w6', x1: 1.7, z1: -0.6, x2: 4.5, z2: -0.6, height: 2.85, thickness: 0.14, color: '#f3f1ec' },
  ];
  const openings = [
    { id: 'o1', wallId: 'w3', type: 'door_single', t: 0.5, width: 0.95, height: 2.12, sillHeight: 0, color: '#8b5e3c' },
    { id: 'o2', wallId: 'w1', type: 'window_wide', t: 0.35, width: 2.4, height: 1.45, sillHeight: 0.78, color: '#334155' },
    { id: 'o3', wallId: 'w4', type: 'window_std', t: 0.5, width: 1.45, height: 1.32, sillHeight: 0.88, color: '#334155' },
    { id: 'o4', wallId: 'w6', type: 'door_single', t: 0.35, width: 0.88, height: 2.12, sillHeight: 0, color: '#8b5e3c' },
  ];
  const floors = [
    { id: 'f1', x: -4.5, z: -3.5, w: 9.0, d: 7.0, material: 'wood', label: 'Studio' },
    { id: 'f2', x: 1.7, z: -3.5, w: 2.8, d: 2.9, material: 'tile', label: 'Bath' },
    { id: 'f3', x: -4.5, z: 3.5, w: 9.0, d: 2.6, material: 'deck', label: 'Deck' },
  ];
  const items = [
    { id: 'i1', type: 'queen_bed', x: -2.8, z: -2.0, rotation: 0, scale: 1 },
    { id: 'i2', type: 'sofa', x: -2.6, z: 1.7, rotation: Math.PI, scale: 1 },
    { id: 'i3', type: 'coffee_table', x: -2.6, z: 0.5, rotation: 0, scale: 1 },
    { id: 'i3b', type: 'tv_console', x: -0.2, z: 1.6, rotation: -Math.PI / 2, scale: 0.9, tvChannel: 'ocean' },
    { id: 'i3c', type: 'wardrobe', x: -4.05, z: -0.3, rotation: Math.PI / 2, scale: 1 },
    { id: 'i3d', type: 'ac_indoor', x: -4.25, z: 1.6, rotation: Math.PI / 2, scale: 1 },
    { id: 'i3e', type: 'ac_outdoor', x: -5.0, z: 1.6, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i4', type: 'stove', x: 3.9, z: 1.0, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i5', type: 'kitchen_sink', x: 3.9, z: 2.2, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i6', type: 'fridge', x: 2.9, z: 0.0, rotation: 0, scale: 1 },
    { id: 'i7', type: 'laundry_tower', x: 2.2, z: -1.3, rotation: Math.PI / 2, scale: 1 },
    { id: 'i8', type: 'shower', x: 3.8, z: -2.8, rotation: 0, scale: 1 },
    { id: 'i9', type: 'toilet', x: 2.2, z: -2.9, rotation: 0, scale: 1 },
    { id: 'i10', type: 'vanity', x: 3.0, z: -3.1, rotation: 0, scale: 1 },
    { id: 'i11', type: 'monstera', x: -3.9, z: 2.9, rotation: 0.4, scale: 1 },
    { id: 'i12', type: 'fiddle_fig', x: 1.1, z: -2.9, rotation: 0, scale: 1 },
    { id: 'i13', type: 'oak_tree', x: -7.5, z: -2.5, rotation: 0, scale: 1 },
    { id: 'i14', type: 'cherry_tree', x: 7.4, z: 2.2, rotation: 0.5, scale: 1 },
    { id: 'i15', type: 'patio_set', x: 2.0, z: 4.8, rotation: 0, scale: 1 },
    { id: 'i16', type: 'flower_bed', x: -2.5, z: 6.7, rotation: 0, scale: 1 },
    { id: 'i17', type: 'bicycle', x: 5.3, z: 2.8, rotation: 0.2, scale: 1 },
  ];
  return { name: 'Cozy Garden Studio', roofColor: '#334155', walls, openings, floors, items };
}

function modernHomePreset() {
  // Modern Single-Story Family Home + Attached Garage (East Wing) + Kids Place + Pool & Yard
  // Main Home: X: -7.5 to +5.5, Z: -4.5 to +4.5
  // Attached Garage: X: +5.5 to +10.7, Z: -2.2 to +4.5
  // Kids Play Room: X: -7.5 to -3.8, Z: +0.5 to +4.5  (Wait: let's keep Master Bedroom big & add dedicated Kids Place on West wing!)
  // Layout:
  //   Living & Dining:   X: -7.5..-0.3, Z: -4.5..0.5
  //   Kitchen:           X: -0.3..3.1,  Z: -4.5..0.5
  //   Laundry Room:      X:  3.1..5.5,  Z: -4.5..0.5
  //   Master Bedroom:    X: -7.5..-2.2, Z:  0.5..4.5
  //   Kids Place (Room): X: -2.2..1.6,  Z:  0.5..4.5 (Wait: hallway needs front entry!)
  // Let's make a clean spacious layout:
  //   Entry Hallway:     X: -0.8..1.8,  Z:  0.5..4.5 (front entry door at South!)
  //   Master Bedroom:    X: -7.5..-0.8, Z:  0.5..4.5 (with Bed, Wardrobe full of clothes, Open Clothes Rack, AC!)
  //   Kids Room (West):  X: -11.2..-7.5, Z: -3.2..3.6 (dedicated Kids Place with Bunk Bed, Teepee, Play Mat & Toys, Art Table!)
  //   Bathroom:          X:  1.8..5.5,  Z:  0.5..4.5
  //   Garage (East):     X:  5.5..11.0, Z: -2.5..4.5 (Car, Cycle, Workbench, Storage Rack, Roll-up Garage Door + Driveway!)
  const walls = [
    // Main house exterior shell
    { id: 'w_north', x1: -7.5, z1: -4.5, x2: 5.5, z2: -4.5, height: 2.95, thickness: 0.20, color: '#f4f1ea' },
    { id: 'w_east', x1: 5.5, z1: -4.5, x2: 5.5, z2: 4.5, height: 2.95, thickness: 0.20, color: '#f4f1ea' },
    { id: 'w_south', x1: 5.5, z1: 4.5, x2: -7.5, z2: 4.5, height: 2.95, thickness: 0.20, color: '#f4f1ea' },
    { id: 'w_west', x1: -7.5, z1: 4.5, x2: -7.5, z2: -4.5, height: 2.95, thickness: 0.20, color: '#f4f1ea' },

    // Kids Place West Wing (-11.3 to -7.5, z: -2.6 to 3.8)
    { id: 'w_kids_n', x1: -11.3, z1: -2.6, x2: -7.5, z2: -2.6, height: 2.95, thickness: 0.18, color: '#eef4ff' },
    { id: 'w_kids_w', x1: -11.3, z1: -2.6, x2: -11.3, z2: 3.8, height: 2.95, thickness: 0.18, color: '#eef4ff' },
    { id: 'w_kids_s', x1: -11.3, z1: 3.8, x2: -7.5, z2: 3.8, height: 2.95, thickness: 0.18, color: '#eef4ff' },

    // Attached Garage East Wing (5.5 to 11.2, z: -2.5 to 4.5)
    { id: 'w_gar_n', x1: 5.5, z1: -2.5, x2: 11.2, z2: -2.5, height: 3.05, thickness: 0.20, color: '#e8ecef' },
    { id: 'w_gar_e', x1: 11.2, z1: -2.5, x2: 11.2, z2: 4.5, height: 3.05, thickness: 0.20, color: '#e8ecef' },
    { id: 'w_gar_s', x1: 11.2, z1: 4.5, x2: 5.5, z2: 4.5, height: 3.05, thickness: 0.20, color: '#e8ecef' },

    // Home Gym Pavilion (North-East Wing overlooking Pool: 5.5 to 11.2, z: -5.8 to -2.5)
    { id: 'w_gym_n', x1: 5.5, z1: -5.8, x2: 11.2, z2: -5.8, height: 2.95, thickness: 0.18, color: '#eef2f6' },
    { id: 'w_gym_e', x1: 11.2, z1: -5.8, x2: 11.2, z2: -2.5, height: 2.95, thickness: 0.18, color: '#eef2f6' },
    { id: 'w_gym_w', x1: 5.5, z1: -5.8, x2: 5.5, z2: -4.5, height: 2.95, thickness: 0.18, color: '#eef2f6' },

    // Interior walls
    { id: 'w_bed_n', x1: -7.5, z1: 0.5, x2: -1.0, z2: 0.5, height: 2.95, thickness: 0.14, color: '#f7f5f0' },
    { id: 'w_bed_e', x1: -1.0, z1: 0.5, x2: -1.0, z2: 4.5, height: 2.95, thickness: 0.14, color: '#f7f5f0' },
    { id: 'w_bath_w', x1: 1.8, z1: 0.5, x2: 1.8, z2: 4.5, height: 2.95, thickness: 0.14, color: '#f7f5f0' },
    { id: 'w_bath_n', x1: 1.8, z1: 0.5, x2: 5.5, z2: 0.5, height: 2.95, thickness: 0.14, color: '#f7f5f0' },
    { id: 'w_laundry_w', x1: 3.1, z1: -4.5, x2: 3.1, z2: 0.5, height: 2.95, thickness: 0.14, color: '#f7f5f0' },
  ];

  const openings = [
    // Front entry door
    { id: 'o_front', wallId: 'w_south', type: 'door_single', t: 0.39, width: 1.05, height: 2.18, sillHeight: 0, color: '#7c4d2b' },
    // Sliding glass patio door (Living -> Back Deck)
    { id: 'o_patio', wallId: 'w_north', type: 'door_double', t: 0.25, width: 2.40, height: 2.20, sillHeight: 0, color: '#334155' },
    // Kitchen window
    { id: 'o_kit_win', wallId: 'w_north', type: 'window_std', t: 0.65, width: 1.55, height: 1.28, sillHeight: 1.02, color: '#334155' },
    // Laundry window
    { id: 'o_laund_win', wallId: 'w_north', type: 'window_std', t: 0.90, width: 1.05, height: 1.10, sillHeight: 1.10, color: '#334155' },
    // Bedroom South window
    { id: 'o_bed_win', wallId: 'w_south', type: 'window_std', t: 0.76, width: 1.65, height: 1.32, sillHeight: 0.88, color: '#334155' },
    // Kids room doorway from Living Room & bright windows
    { id: 'o_kids_door', wallId: 'w_west', type: 'door_single', t: 0.62, width: 0.95, height: 2.10, sillHeight: 0, color: '#3b82f6' },
    { id: 'o_kids_win1', wallId: 'w_kids_w', type: 'window_wide', t: 0.50, width: 2.20, height: 1.35, sillHeight: 0.85, color: '#334155' },
    { id: 'o_kids_win2', wallId: 'w_kids_s', type: 'window_std', t: 0.50, width: 1.45, height: 1.25, sillHeight: 0.90, color: '#334155' },
    // Garage rollup door (South wall) + interior entry from Laundry + Garage side window
    { id: 'o_garage_main', wallId: 'w_gar_s', type: 'garage_door', t: 0.50, width: 3.80, height: 2.38, sillHeight: 0, color: '#e2e8f0', garageOpen: true },
    { id: 'o_garage_in', wallId: 'w_east', type: 'door_single', t: 0.42, width: 0.92, height: 2.10, sillHeight: 0, color: '#64748b' },
    { id: 'o_garage_win', wallId: 'w_gar_e', type: 'window_std', t: 0.35, width: 1.40, height: 1.00, sillHeight: 1.35, color: '#334155' },
    // Home Gym doors & panoramic pool-view window
    { id: 'o_gym_door', wallId: 'w_gar_n', type: 'door_single', t: 0.20, width: 0.95, height: 2.10, sillHeight: 0, color: '#334155' },
    { id: 'o_gym_patio', wallId: 'w_gym_n', type: 'door_double', t: 0.42, width: 2.20, height: 2.18, sillHeight: 0, color: '#334155' },
    { id: 'o_gym_win', wallId: 'w_gym_e', type: 'window_wide', t: 0.50, width: 2.00, height: 1.45, sillHeight: 0.78, color: '#334155' },
    // Interior doors
    { id: 'o_bed_door', wallId: 'w_bed_e', type: 'door_single', t: 0.25, width: 0.92, height: 2.10, sillHeight: 0, color: '#8b5e3c' },
    { id: 'o_bath_door', wallId: 'w_bath_w', type: 'door_single', t: 0.25, width: 0.88, height: 2.10, sillHeight: 0, color: '#8b5e3c' },
    { id: 'o_laund_door', wallId: 'w_laundry_w', type: 'door_single', t: 0.75, width: 0.90, height: 2.10, sillHeight: 0, color: '#8b5e3c' },
  ];

  const floors = [
    { id: 'f_living', x: -7.5, z: -4.5, w: 13.0, d: 9.0, material: 'wood', label: 'Living & Dining' },
    { id: 'f_kitchen', x: -0.6, z: -4.5, w: 3.7, d: 5.0, material: 'tile', label: 'Kitchen' },
    { id: 'f_laundry', x: 3.1, z: -4.5, w: 2.4, d: 5.0, material: 'tile', label: 'Laundry' },
    { id: 'f_bath', x: 1.8, z: 0.5, w: 3.7, d: 4.0, material: 'tile', label: 'Bathroom' },
    { id: 'f_bed', x: -7.5, z: 0.5, w: 6.5, d: 4.0, material: 'carpet', label: 'Master Bedroom' },
    { id: 'f_kids', x: -11.3, z: -2.6, w: 3.8, d: 6.4, material: 'playfloor', label: 'Kids Place' },
    { id: 'f_garage', x: 5.5, z: -2.5, w: 5.7, d: 7.0, material: 'concrete', label: 'Garage' },
    { id: 'f_gym', x: 5.5, z: -5.8, w: 5.7, d: 3.3, material: 'gymfloor', label: 'Home Gym' },
    { id: 'f_driveway', x: 5.8, z: 4.5, w: 5.1, d: 5.5, material: 'concrete', label: 'Driveway' },
    { id: 'f_deck', x: -7.5, z: -8.3, w: 9.2, d: 3.8, material: 'deck', label: 'Back Deck' },
    { id: 'f_pool_stone', x: 1.7, z: -10.5, w: 6.8, d: 6.0, material: 'stone', label: 'Pool Terrace' },
    { id: 'f_entry', x: -0.8, z: 4.5, w: 2.6, d: 4.2, material: 'stone', label: 'Entry Path' },
  ];

  const items = [
    // --- LIVING ROOM (with Live Running 4K TV & Wall AC!) ---
    { id: 'i_rug', type: 'rug', x: -4.5, z: -1.8, rotation: 0, scale: 1 },
    { id: 'i_sec', type: 'sectional', x: -5.1, z: -1.7, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_ctab', type: 'coffee_table', x: -4.0, z: -1.7, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_tv', type: 'tv_console', x: -1.85, z: -1.8, rotation: -Math.PI / 2, scale: 1, tvChannel: 'ocean' },
    { id: 'i_ac_liv', type: 'ac_indoor', x: -7.25, z: -3.6, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_lamp1', type: 'floor_lamp', x: -6.8, z: -3.8, rotation: 0, scale: 1 },
    { id: 'i_dining', type: 'dining_set', x: -2.2, z: -3.4, rotation: 0, scale: 1 },

    // --- KITCHEN (Stove, Fridge, Sink, Island) ---
    { id: 'i_stove', type: 'stove', x: 2.55, z: -2.4, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i_ksink', type: 'kitchen_sink', x: 1.2, z: -4.05, rotation: 0, scale: 1 },
    { id: 'i_kcnt', type: 'cabinet_counter', x: 2.55, z: -3.45, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i_fridge', type: 'fridge', x: 0.0, z: -4.0, rotation: 0, scale: 1 },
    { id: 'i_island', type: 'kitchen_island', x: 0.95, z: -1.85, rotation: 0, scale: 1 },

    // --- LAUNDRY ROOM ---
    { id: 'i_washer', type: 'washer', x: 4.95, z: -3.65, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i_dryer', type: 'dryer', x: 4.95, z: -2.90, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i_lsink', type: 'laundry_sink', x: 3.65, z: -3.85, rotation: 0, scale: 1 },

    // --- HOME GYM (Treadmill, Bench Press, Dumbbell Rack, Spin Bike, Yoga Mat, Power Tower) ---
    { id: 'i_tread', type: 'treadmill', x: 6.55, z: -4.45, rotation: Math.PI, scale: 1 },
    { id: 'i_sbike', type: 'exercise_bike', x: 7.75, z: -4.55, rotation: Math.PI, scale: 1 },
    { id: 'i_bpress', type: 'bench_press', x: 9.6, z: -4.4, rotation: 0, scale: 1 },
    { id: 'i_drack', type: 'dumbbell_rack', x: 10.65, z: -3.9, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i_ymat', type: 'yoga_mat', x: 8.35, z: -3.25, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_ptower', type: 'pullup_station', x: 6.25, z: -3.15, rotation: Math.PI / 2, scale: 1 },

    // --- GARAGE (Car, Cycle, Tool Workbench, Storage Rack) ---
    { id: 'i_car', type: 'car', x: 7.7, z: 1.25, rotation: 0, scale: 1, color: '#dc2626' },
    { id: 'i_cycle', type: 'bicycle', x: 10.1, z: 1.35, rotation: -0.15, scale: 1, color: '#10b981' },
    { id: 'i_bench_gar', type: 'garage_workbench', x: 7.9, z: -2.0, rotation: 0, scale: 1 },
    { id: 'i_rack_gar', type: 'garage_shelf', x: 10.1, z: -2.0, rotation: 0, scale: 1 },

    // --- KIDS PLACE (Indoor Kids Room: Bunk Bed, Play Teepee, Play Mat & Toys, Art Table!) ---
    { id: 'i_kbunk', type: 'kids_bunk_bed', x: -10.5, z: 2.3, rotation: 0, scale: 1, color: '#3b82f6' },
    { id: 'i_kteepee', type: 'kids_teepee', x: -10.2, z: -1.5, rotation: 0.6, scale: 1 },
    { id: 'i_kmat', type: 'kids_playmat', x: -8.9, z: 0.2, rotation: 0, scale: 1 },
    { id: 'i_ktable', type: 'kids_table', x: -8.6, z: 2.6, rotation: 0, scale: 1 },

    // --- MASTER BEDROOM (with Clothes-Packed Wardrobe, Open Clothes Rack & Wall AC!) ---
    { id: 'i_bed', type: 'queen_bed', x: -6.1, z: 2.5, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_ns1', type: 'nightstand', x: -6.9, z: 1.25, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_ns2', type: 'nightstand', x: -6.9, z: 3.75, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_ward', type: 'wardrobe', x: -3.2, z: 0.96, rotation: 0, scale: 1, wardrobeOpen: true },
    { id: 'i_crack', type: 'clothes_rack', x: -1.65, z: 3.85, rotation: Math.PI, scale: 1 },
    { id: 'i_desk', type: 'desk_chair', x: -3.4, z: 3.85, rotation: Math.PI, scale: 1 },
    { id: 'i_ac_bed', type: 'ac_indoor', x: -5.4, z: 0.72, rotation: 0, scale: 1 },

    // --- BATHROOM ---
    { id: 'i_tub', type: 'bathtub', x: 4.35, z: 3.85, rotation: Math.PI, scale: 1 },
    { id: 'i_shower', type: 'shower', x: 4.75, z: 1.25, rotation: 0, scale: 1 },
    { id: 'i_vanity', type: 'vanity', x: 3.3, z: 0.95, rotation: 0, scale: 1 },
    { id: 'i_toilet', type: 'toilet', x: 2.4, z: 3.9, rotation: Math.PI, scale: 1 },

    // --- OUTDOOR AC CONDENSER BOXES ---
    { id: 'i_ac_out1', type: 'ac_outdoor', x: -8.1, z: -3.6, rotation: -Math.PI / 2, scale: 1 },
    { id: 'i_ac_out2', type: 'ac_outdoor', x: 11.75, z: -1.6, rotation: Math.PI / 2, scale: 1 },

    // --- INDOOR PLANTS ---
    { id: 'i_p1', type: 'fiddle_fig', x: -6.85, z: -0.15, rotation: 0.4, scale: 1 },
    { id: 'i_p2', type: 'monstera', x: -1.65, z: -3.9, rotation: 0.9, scale: 1 },
    { id: 'i_p3', type: 'snake_plant', x: 1.2, z: 3.95, rotation: 0, scale: 1 },
    { id: 'i_p4', type: 'indoor_palm', x: -4.7, z: 3.85, rotation: 0.2, scale: 1 },
    { id: 'i_p5', type: 'planter_bench', x: 0.1, z: 0.25, rotation: 0, scale: 1 },

    // --- BACKYARD, KIDS PLAYGROUND, POOL, TREES & OUTDOOR PLANTS ---
    { id: 'i_pool', type: 'pool', x: 4.8, z: -8.2, rotation: 0, scale: 1 },
    { id: 'i_patio', type: 'patio_set', x: -4.2, z: -6.4, rotation: 0.2, scale: 1 },
    { id: 'i_grill', type: 'bbq_grill', x: -0.2, z: -5.2, rotation: 0, scale: 1 },
    { id: 'i_kplay', type: 'kids_playground', x: -10.5, z: -7.2, rotation: 0.25, scale: 1 },
    { id: 'i_oak1', type: 'oak_tree', x: -13.5, z: -5.0, rotation: 0.3, scale: 1.05 },
    { id: 'i_pine1', type: 'pine_tree', x: 11.2, z: -9.0, rotation: 0, scale: 1.1 },
    { id: 'i_palm1', type: 'palm_tree', x: 9.8, z: -7.6, rotation: 0.6, scale: 1 },
    { id: 'i_cherry1', type: 'cherry_tree', x: -11.8, z: 6.4, rotation: 0.1, scale: 1 },
    { id: 'i_oak2', type: 'oak_tree', x: 13.4, z: 2.2, rotation: 1.2, scale: 0.95 },
    { id: 'i_bush1', type: 'outdoor_bush', x: -6.2, z: 5.5, rotation: 0, scale: 1 },
    { id: 'i_bush2', type: 'outdoor_bush', x: -4.4, z: 5.5, rotation: 0.5, scale: 0.9 },
    { id: 'i_bush3', type: 'outdoor_bush', x: 3.8, z: 5.5, rotation: 0.2, scale: 1 },
    { id: 'i_fbed1', type: 'flower_bed', x: -6.8, z: -9.6, rotation: 0, scale: 1 },
    { id: 'i_fbed2', type: 'flower_bed', x: 4.1, z: 6.1, rotation: 0, scale: 1 },
    { id: 'i_hedge1', type: 'hedge_row', x: -12.6, z: -0.5, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_hedge2', type: 'hedge_row', x: -12.6, z: 1.9, rotation: Math.PI / 2, scale: 1 },
    { id: 'i_agave1', type: 'outdoor_agave', x: -1.5, z: 5.4, rotation: 0, scale: 1 },
    { id: 'i_agave2', type: 'outdoor_agave', x: 2.4, z: 5.4, rotation: 0.8, scale: 1 },
    { id: 'i_bench1', type: 'outdoor_bench', x: -4.0, z: -9.5, rotation: 0, scale: 1 },
  ];

  return {
    name: 'Modern Family Home & Garage',
    roofColor: '#334155',
    walls,
    openings,
    floors,
    items,
  };
}
