import {readFileSync} from 'node:fs'
import {base} from './docs/base.js'
import {replay,solve,recovery} from './docs/route.js'
import {examples,summarize} from './docs/ledger.js'
const [cmd='solve',value]=process.argv.slice(2)
const stdin=()=>JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))
let result
if(cmd==='solve'){
 const config=value==='-'?stdin():base
 const {best,nearest,counts,ties}=solve(config)
 result={counts,ties,best,nearest,alternatives:best?[]:recovery(config)}
}else if(cmd==='check')result=replay(base,value)
else if(cmd==='receipts')result=summarize(value==='-'?stdin():examples())
else if(cmd==='sample')result=base
else if(cmd==='events')result=examples()
else throw new RangeError('solve | check BCDFEA | receipts | sample | events')
console.log(JSON.stringify(result,null,2))
