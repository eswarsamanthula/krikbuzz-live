import {execFileSync as run} from 'node:child_process'
const git=(...args)=>run('git',args,{encoding:'utf8',maxBuffer:32e6})
const suspicious=/-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-|gsk_)[\w-]{24,}|postgres(?:ql)?:\/\/[^/\s]+:[^/\s]+@|(?:JWT_SECRET|API_KEY|PASSWORD)[ \t]*=[ \t]*["']?[\w+/.-]{12,}/i
for(const name of git('ls-files').trim().split('\n')){
 if(/(^|\/)\.env(?!\.example$)|\.(pem|key)$|^\.local\//.test(name))throw Error('Review '+name)
}
if(suspicious.test(git('diff','--cached'))||suspicious.test(git('log','--all','-p','--format=')))throw Error('Review history')
console.log('Index and history pattern scan passed')


