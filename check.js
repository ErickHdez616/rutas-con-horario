import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
import {base} from './docs/base.js'
import {solve} from './docs/route.js'
let scenarios=0, sequences=0, hasPlan=0, tied=0, nearestWorks=0, sameRoad=0
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 if(!line.trim())continue
 const [capacity,delay,minutesPerBlock,shift,expect]=JSON.parse(line)
 const {best,counts,ties,nearest}=solve({...base,capacity,delay,minutesPerBlock,shift})
 assert.deepEqual([counts.ok,ties,best?[best.road,best.end,best.order]:null],expect,line)
 if(best)hasPlan++
 if(ties>1)tied++
 if(nearest.feasible)nearestWorks++
 if(best&&best.road===nearest.road&&!nearest.feasible)sameRoad++
 sequences+=counts.all
 scenarios++
}
assert.equal(scenarios,480)
assert.equal(sequences,345600)
console.log(JSON.stringify({scenarios,sequences,hasPlan,impossible:scenarios-hasPlan,tied,nearestWorks,sameRoad},null,2))
