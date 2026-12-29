import {test} from 'node:test'
import assert from 'node:assert/strict'
import {examples,parseNotes,calculate,asNotes} from '../src/context.js'
test('统计来自材料，顺序不影响结果',()=>{
 assert.deepEqual(calculate({}).counts,[2,4])
 const result=calculate(examples)
 assert.deepEqual(result.counts,[5,4])
 assert.equal(result.total,11)
 assert.deepEqual(calculate({settings:examples.settings,feedback:[...examples.feedback].reverse()}).counts,[5,4])
 assert.deepEqual(result.free,['720p'])
})
test('替换反馈、去重、人工改判',()=>{
 let feedback=parseNotes('小钟：怎么加字幕？\n小钟: 字幕呢，找不到。\nP01：字幕在哪？\n阿花：导出必须要交钱吗？\n小钟：保存要会员吗？')
 assert.deepEqual(calculate({feedback}).counts,[3,6])
 assert.deepEqual(calculate({feedback:feedback.map(r=>({...r,tag:0}))}).counts,[2,4])
 assert.deepEqual(calculate({feedback:parseNotes(asNotes(examples.feedback))}).counts,[5,4])
 assert.deepEqual(calculate({feedback:parseNotes('不相关的评论')}).counts,[2,4])
})
test('收费条件变化时不承诺免费',()=>{
 assert.match(calculate({settings:[true,true,false]}).plan,/720p、1080p/)
 assert.doesNotMatch(calculate({settings:[false,false,false]}).draft,/免费/)
 assert.match(calculate({feedback:examples.feedback.slice(0,2)}).plan,/再决定/)
})
