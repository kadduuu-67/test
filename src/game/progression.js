const KEY='wayfarer-unlocked-levels';
export function getUnlocked(){try{return Math.max(1,Number(localStorage.getItem(KEY)||1));}catch{return 1;}}
export function completeLevel(level){const next=Math.max(getUnlocked(),Math.min(10,level+1));localStorage.setItem(KEY,String(next));return next;}
