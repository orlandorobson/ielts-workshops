// Anonymous practice language drawn from the agreed teaching priorities.
export const words = [
 ['students','the percentage of students','The percentage of students using AI increased.'],
 ['using','using AI','Students spent an average of six hours using AI.'],
 ['percentage','the highest percentage of','Engineering had the highest percentage of weekly AI users.'],
 ['average','an average of','Business students spent an average of 6.2 hours using AI.'],
 ['weekly','at least weekly','82% of Engineering students used AI at least weekly.'],
 ['different','four different groups','The table compares four different groups of students.'],
 ['information','useful information','The table provides useful information about AI use.'],
 ['important','is important for','Education is important for young people.'],
 ['people','helps people to','Technology helps people to save time.'],
 ['friends','keep in touch with friends','Social media helps people to keep in touch with friends.'],
 ['least','the lowest figure','Health Sciences had the lowest figure for weekly AI use.'],
 ['together','work together','Students can work together online.']
];
// Each family supplies a complete model before supported and independent practice.
export const families = [
 {id:'introduce',task:1,title:'Introduce a visual',cluster:'The table shows',model:'The table shows the percentage of students using AI.',variation:'The graph shows the number of streaming TV users.',stem:'The table shows the percentage of students ',ending:'using AI.',cue:'Introduce a pie chart showing the distribution of online sales.',adapt:'The pie chart shows the distribution of online sales.',produce:'Introduce a bar chart showing the percentage of adults using public transport.',example:'The bar chart shows the percentage of adults using public transport.'},
 {id:'figures',task:1,title:'Report figures naturally',cluster:'an average of',model:'Business students spent an average of 6.2 hours using AI.',variation:'Engineering students spent an average of 4.8 hours using AI.',stem:'Business students spent ',ending:'an average of 6.2 hours using AI.',cue:'Health Sciences students: average time using AI = 3.1 hours.',adapt:'Health Sciences students spent an average of 3.1 hours using AI.',produce:'Arts and Humanities students: average time using AI = 5.4 hours. Report the figure.',example:'Arts and Humanities students spent an average of 5.4 hours using AI.'},
 {id:'change',task:1,title:'Describe rises and falls',cluster:'increased from … to',model:'Bus use increased from 21% to 39%.',variation:'Car use fell from 54% to 29%.',stem:'Bus use increased ',ending:'from 21% to 39%.',cue:'Bicycle use: 7% in 2005; 17% in 2025. Describe the change.',adapt:'Bicycle use increased from 7% to 17%.',produce:'Walking: 15% in 2005; 12% in 2025. Describe the change.',example:'Walking fell from 15% to 12%.',note:'21% to 39% is an increase of 18 percentage points.'},
 {id:'compare',task:1,title:'Compare and summarise',cluster:'while / but',model:'Bus use increased, while car use decreased.',variation:'Health Sciences had the lowest weekly AI use but the highest level of formal training.',stem:'Bus use increased, ',ending:'while car use decreased.',cue:'In 2025: bus use = 39%; car use = 29%. Compare them.',adapt:'Bus use was higher than car use in 2025.',produce:'Engineering: 82% weekly AI use. Health Sciences: 48%. Compare these figures.',example:'Weekly AI use was higher in Engineering than in Health Sciences.'},
 {id:'process',task:1,title:'Describe a process',cluster:'are + past participle',model:'The bottles are washed.',variation:'The bottles are filled and sealed.',stem:'The bottles are ',ending:'washed.',cue:'After washing, bottles go through filling and sealing. Describe this stage.',adapt:'The bottles are filled and sealed.',produce:'Paper goes through collection and recycling. Write one process sentence.',example:'The paper is collected and recycled.',note:'Use are for bottles; use is for paper.'},
 {id:'opinion',task:2,title:'Give an opinion and a reason',cluster:'I believe that / One of the main reasons',model:'I believe that education is important.',variation:'I believe that technology can improve education.',stem:'I believe that ',ending:'education is important.',cue:'Give an opinion about public transport. Use: can reduce traffic.',adapt:'I believe that public transport can reduce traffic.',produce:'Give your opinion about online learning, then explain one reason.',example:'I believe that online learning is useful. One of the main reasons is the flexibility.'},
 {id:'benefit',task:2,title:'Explain benefits and results',cluster:'This helps people to / As a result',model:'This helps people to find jobs.',variation:'As a result, people can save time.',stem:'This helps people to ',ending:'find jobs.',cue:'Online study lets students learn at home. Explain a benefit.',adapt:'This helps students to save time.',produce:'Explain one benefit of public transport and its result.',example:'Public transport helps people to travel cheaply. As a result, they can save money.'},
 {id:'example',task:2,title:'Give examples and contrasts',cluster:'For example / However',model:'For example, students can study online.',variation:'However, there are some disadvantages.',stem:'For example, ',ending:'students can study online.',cue:'Give an example of learning with technology: watch educational videos.',adapt:'For example, students can watch educational videos.',produce:'Give one advantage of online study, an example and a possible disadvantage.',example:'Online study is flexible. For example, students can learn at home. However, some students may feel isolated.'}
];
export const normalise = value => value.trim().replace(/\s+/g,' ').replace(/[’]/g,"'");
export function accuracy(actual, expected) {
 const a=[...normalise(actual)], b=[...normalise(expected)];
 let previous=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++)row[j]=Math.min(row[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));previous=row;}
 return Math.max(0,Math.round(100*(1-previous[b.length]/Math.max(a.length,b.length,1))));
}
