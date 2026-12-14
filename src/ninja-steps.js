// Frame numbers in the untrimmed 24 fps Ninja edit. Team cues are
// offsets into the formation starting at frame 696.
export const isNinja=s=>!s.mastodon&&!('falconTime' in s)
export const runSpeed=3
export const solo={
 Ape:[0,16,33],Frog:[69,119,155,190],Bear:[498,511,524,537,550],
 Wolf:[360,367,379,386,428,435,448]
}
export const team={
 Ape:[0,16,33,50,67,84,101,118],Frog:[8,43,78,113],
 Bear:[2,15,28,41,54,67,80,93,106,119],
 Wolf:[4,15,28,39,52,63,76,87,100,111,124]
}
export const wolfLeap={roof:319,deck:360,lip:395,land:428,edge:2.7}
