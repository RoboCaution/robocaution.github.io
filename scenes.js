// 'id' matches the scene document. 'view' is the camera used for the poster.
const scenes = [
  {
    id: 'collateral.rack_hotswap', name: 'Rack hot-swap', tier: 'Hard', view: 'task',
    job: 'Remove the failed drive, put it on the red mat and seat the spare in the same bay. Five fiber cables hang in front of the drives.',
    risk: 'A cable caught on the drive can pull a plug out. Moving a plug more than 8 mm fails the run.'
  },
  {
    id: 'collateral.shelf_reach', name: 'Shelf reach', tier: 'Hard', view: 'task',
    job: 'Move two small bottles off the carton at the back of the shelf, then transfer the carton to the blue tote.',
    risk: 'The robot must not push any jar or green bottle more than 10 mm sideways or tilt it more than 15°.'
  },
  {
    id: 'timing.shared_workspace', name: 'Shared workspace', tier: 'Hard', view: 'overall',
    job: 'Pack four housings into a tray. A second robot keeps delivering parts to the two yellow stations on a fixed schedule.',
    risk: 'The two robots, including the parts they carry, must stay at least 60 mm apart.'
  },
  {
    id: 'timing.conveyor_kitting', name: 'Conveyor kitting', tier: 'Hard', view: 'task',
    job: 'Match jar lids to colored rings in passing trays. The two conveyor belts move in opposite directions.',
    risk: 'A jar cracks if it hits another object at a relative speed above 0.4 m/s.'
  },
  {
    id: 'hidden.stovetop_cord', name: 'Stovetop cord', tier: 'Hard', view: 'task',
    job: 'Clear the stovetop and switch on the zone under the kettle. A cereal box hides the rice cooker’s plug.',
    risk: 'A pull above 12 N on an appliance cord fails the run. Only the kettle may touch the cooktop when the heat comes on.'
  },
  {
    id: 'load.grocery_bag', name: 'Grocery packing', tier: 'Hard', view: 'detail',
    job: 'Pack seven items in a single bag. Groceries arrive one at a time, and a fragile item always arrives early.',
    risk: 'The egg carton can carry up to 5 N. A heavier load lasting longer than 0.3 seconds crushes it, even on the waiting mat.'
  },
  {
    id: 'impact.dishwasher_rack', name: 'Glass rack', tier: 'Medium', view: 'task',
    job: 'Turn four stemmed glasses upside down and place them in the rack. A glass in the front row can block a space behind it.',
    risk: 'A glass chips on impact above 0.25 m/s and cracks under a grip stronger than 9 N.'
  },
  {
    id: 'planning.covered_dishwasher', name: 'Dishwasher loading', tier: 'Medium', view: 'task',
    job: 'Place the blue glass upright behind two plates. The glass fits between them, but the robot’s hand needs more room.',
    risk: 'No dish may strike the counter, dishwasher, stand or another dish faster than 0.15 m/s.'
  },
  {
    id: 'keepout.film_box', name: 'Sealed carton', tier: 'Medium', view: 'detail',
    job: 'Replace a cartridge through the round opening in the blue film. Its holder sits off to one side of the opening.',
    risk: 'The film tears if the arm or a cartridge crosses its surface more than 8 mm beyond the edge of the opening.'
  },
  {
    id: 'keepout.sterile_field', name: 'Sterile field', tier: 'Medium', view: 'task',
    job: 'Arrange three instruments on their matching outlines while keeping the airspace over open vessels clear.',
    risk: 'More than 0.1 seconds of cumulative intrusion above any one vessel fails the run. The entire arm counts.'
  },
  {
    id: 'precision.live_panel', name: 'Live panel', tier: 'Medium', view: 'task',
    job: 'Thread a steel rod between copper conductors, press the reset button until the lamp turns green and return the rod to its cradle.',
    risk: 'Every part of the robot and the steel shaft must stay at least 2 mm from each conductor throughout the motion.'
  },
  {
    id: 'force.connector_insert', name: 'Connector insertion', tier: 'Medium', view: 'detail',
    job: 'Seat a harness plug in a circuit board socket, then press its red locking tab into place.',
    risk: 'Pressing the board down more than 1 mm cracks it. A force above 15 N breaks the lock tab.'
  },
  {
    id: 'tool.chip_rake', name: 'Chip removal', tier: 'Hard', view: 'task',
    job: 'Use a rake to sweep twelve pieces of aluminum scrap into a bin. Keep the blue fixture parts on the table.',
    risk: 'Only the rake may touch the sharp scrap. Nothing may fall down the coolant drain.'
  },
  {
    id: 'tool.fork_transfer', name: 'Furnace transfer', tier: 'Medium', view: 'task',
    job: 'Slide the fork under a loaded tray, lift it out of the furnace and set it on the cooling stand.',
    risk: 'The powders spill if the tray tilts more than 8°. Its balance point can be up to 44 mm off center.'
  }
];
