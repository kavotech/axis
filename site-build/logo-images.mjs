// Photos showing the "EAT ME" brand, Nature's Pride logos (uniforms, buildings, trucks, boxes),
// certificates or infographics. None can be cleaned without redrawing them, so:
// - packaging shots in product galleries are dropped (MEDIA_REMOVE);
// - any other use is swapped for a clean photo of a similar kind (MEDIA_REPLACE).

// gallery-only packaging photos (punnets, sleeves, boxes, crates, flow packs, nets)
export const MEDIA_REMOVE = new Set(`
r40nnvvz hkzfu5v4 edwn1lfd fxearoc3 nr4f3t5k ukxdkvdx v43nxh1h mvscmz0l ryzdgpxx zqnep12k zodcme2v rtiluils
ystfq3jg smvnojrg 4cqbc22o zxrpejjj ri4ik3aj 5fdbzuxe 3iyekpdv e4ifk3kh tkxfe5in wc4c23g1 5igfpcok o0hkslod
w5lbt2ej nnnpmntr 3xkf4ii1 xpxoijws ai1fp02d tbsanhaf gjvlj03u 54xdhhqx vyhnytvw zltb0b2m 05ti5ryu suvf0kcz
jdjalcah 1dmjzjsj vowec54x ktbbrgqb 0mgb441o fjgcapyf ckphojc3
`.trim().split(/\s+/));

// clean photos used as replacements (no brands, logos or text)
const POOL = `wrffjtor lxvlbijy oodnnj4d 5y5kn2fg 3txfhla5 w5de0soj ntfpfqqz l4rj2p5n hvige2ip lavp44ad
ju5pqgdu xuabc0dt 5h2f2wer olmbnt3m cighzxdm 1jonxbjb thlneklh 42uj03cp mjnngs1n gyegvccz`.trim().split(/\s+/);

const LOGO = `cqrf0f1c mq2pa51z adkkesjm 12xp51b2 iw2pwytp ottctuk5 k0rp1tro k05h351e nvxccljp ux1foadl c4vikbqt
wn5b1ypk awpftkd3 sgkjt3yn iigpmlvh b3bdpqto me5h3huw ruulfbnd xtlf3fkt czao02qw 2jwlpjhy p11pr1oy z5ybyltq
x3ljxmsh bcrflrro 51ahrx11 hc4ddx3z t0nmq24w 5wjpzxfy 2gveoobg mijnyrsq pk5ilnkq 1capmhgl ckhbrc1k sa5pntyn
ye0fqb30 imcdhl2d kxsdhdij ehsaf4ql dmfplbir ie5o43ex 5jacypfa w4wgbo4w`.trim().split(/\s+/);

export const MEDIA_REPLACE = Object.fromEntries([...LOGO, ...MEDIA_REMOVE].map((id, i) => [id, POOL[i % POOL.length]]));
