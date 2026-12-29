import {readFile} from 'node:fs/promises';

// Three ships GLSL chunks as quoted strings. Keep line breaks, preprocessor
// directives and operators intact, only dropping redundant whitespace.
export const compactShaders={
 name:'compact-shaders',
 setup(build){
  build.onLoad({filter:/three\.module\.js$/},async({path})=>{
   const source=await readFile(path,'utf8');
   const contents=source.replace(/^((?:const|var) [\w$]+ = )(".*\\n.*");$/gm,(line,start,literal)=>{
    const glsl=JSON.parse(literal);
    const compact=glsl.split('\n').map(part=>{
     const trimmed=part.trim();
     return trimmed.startsWith('#')?trimmed:trimmed.replace(/ *([,;(){}=]) */g,'$1');
    }).join('\n');
    return start+JSON.stringify(compact)+';';
   });
   return {contents};
  });
 }
};
