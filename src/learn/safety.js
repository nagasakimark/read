// Wrong answers are made by swapping one sound in a word, so they can spell anything.
// None of these may ever reach a child's screen: swear words, sexual words, slurs (including
// anti-Japanese ones), violence, drugs, and a few rude Japanese words in romaji.
// The list is ROT13 so that school web filters do not block the file. To read or extend it:
//   node -e "import('./src/learn/safety.js').then(m=>console.log([...m.BLOCKED].join(' ')))"
const rot = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
export const BLOCKED = new Set(rot(`
nub nefr nefrf nff nffrf nmm onxn onfgneq oryyraq ovpu ovgpu ovgpurf oybbql obxr obzo obzorq obzof obaqntr obat obatf obbo obbof obbmr obbmrq oen oenf
oernfg oernfgf ohttre ohz ohzf ohfgl ohfh ohgg ohggf pnjx puvapuv puvax puvaxb puvaxf pyvg pbp pbpnvar pbpx pbpxrq pbpxf pbx pbxr pbbpu pbba pbbaf
pbecfr penpxre penc pencc penccl pencf pevccyr pebgpu phz phzzre phzf phaal phag phagf qntb qnz qnza qnzarq qrnq qrngu qrnguf qroh qrzba qrivy qvpx
qvpxrq qvpxf qvr qvrq qvrf qvx qvax qbttvat qbat qbbpu qbbfu qbcr qbcrf qbhpur qeht qehtf qhpur qlvat qlxr qlxrf rgn snpx snt snttbg sntf snaal sneg
snegrq snegf sngfb snggl spx srpx srypu svfgrq svfgre synatr sbnq sbbx shp shpu shpx shpxrq shpxre shpxf sht shx shxf shk tny tnfu tnl tnlf trl tvg
tvgf tbq tbbx tbbxf tebva tha thaarq thaf tlc tlcb tlcfl untr unatrq unfu urro urrof uryy uryyf urebva ub ubr ubrf ubzb ubzbf ubaxl ubbpu ubbgpu ubeal
ubf uhzc uhzcrq uhzcvat uhzcf uhffl vaprfg vfvf wnc wncf wrj wrjf wvm wvmm whaxvr whaxl xnjx xvxr xvxrf xvyy xvyyrq xvyyre xvyyf xvzb xxx xyna xabo
xabof xbpx xenhg xhz xhzzre xhag xhfb yrpu yrfovna yrfob yrm yhor yhfg yhfgl znax znaxb zrgu zvqtrg zvys zvatr zbat zbatf zhss zheqre anq anxrq anmv
anmvf arteb avt avtre avttn avttre avttref avttyr avtf avcf abo abof abbfr ahqr ahqrf betnfz betl cnrqb cnxv cnxvf crpxre crqb crr crrq crrf cravf
crei creir creireg cuhpx cvzc cvzcf cvff cvffrq cvffre cvffrf cbb cbba cbbc cbbcrq cbbcf cbea cbeab ceng cevpx cevpxf cevt ceba cehqr chor chorf chovp
chaxl chff chffl dhrns dhrrs dhrre dhvz encr encrq encre encrf encrl encvfg enhapu ergneq ergneqf evzzvat fngna fpuybat fpehq frzra frk frkrq frkrf
frkl funt fung furvg fuvrg fuvg fuvgr fuvgrq fuvgf fuvgg fuvggvat fuvm fubbg fxnax fynt fynir fynirf fyhg fyhgf fzhg fzhggl fangpu fahss fbq fbqf
fcnax fcnaxrq fcnaxf fcnfgvp fcnm fcrez fcvp fcvpx fcvx fchax fdhnj fgno fgnoorq fgnof fgbarq fgehzcrg fhpx fhvpvqr gneq grrm greq gubat guht gvg gvgf
gvgg gvggvrf gvggl gbqtre gbxr gbff gbffre genaal gheq gheqf ghfu gjng hapuv haxb int intvan incr incrq incrf jnq jnat jnax jnaxrq jnaxre jnaxf jrrq
jrapu juber jvttre jvyyl jbt jbtf jbzo jbc jbcf
`).trim().split(/\s+/));
// Fragments that are never part of an innocent option in this course.
const PARTS = rot('shpx phag avtt snttb jnax fuvg cvff juber gjng crqb').split(' ');
const INNOCENT = new Set([]);
export const isUnsafe = text => {
  const t = String(text).toLowerCase().replace(/[^a-z]/g, '');
  return BLOCKED.has(t) || (!INNOCENT.has(t) && PARTS.some(p => t.includes(p)));
};
