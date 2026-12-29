/* La única parte que habla con la IA de Anthropic. El precio va por millón de tokens, en dólares, y sale de platform.claude.com (29 dic 2026). Al cambiar de modelo hay que cambiar también el precio. */
import Anthropic from '@anthropic-ai/sdk';
import {ESQUEMA} from './nucleo/conversa.js';
const MODELO='claude-haiku-5-5',PRECIO={entra:.1,guarda:.125,relee:.01,sale:.5};
export const costo=u=>(u.input_tokens||0)*PRECIO.entra+(u.cache_creation_input_tokens||0)*PRECIO.guarda+(u.cache_read_input_tokens||0)*PRECIO.relee+(u.output_tokens||0)*PRECIO.sale;   // en millonésimas de dólar
const motivo=e=>e instanceof Anthropic.AuthenticationError||e instanceof Anthropic.PermissionDeniedError?'iaClave':e instanceof Anthropic.RateLimitError?'iaLimite':e instanceof Anthropic.APIError&&(e.status===402||/credit balance/i.test(e.message))?'iaSaldo':'iaNoResponde';
/* devuelve {r,micros,error}. Nunca lanza: si falla, contestan las reglas */
export async function conversa(env,t){
  try{
    const c=new Anthropic({apiKey:env.ANTHROPIC_API_KEY,...(env.IA_URL?{baseURL:env.IA_URL}:{})});
    const m=await c.messages.create({model:MODELO,max_tokens:4000,system:[{type:'text',text:t.fijo,cache_control:{type:'ephemeral'}},{type:'text',text:t.ahora}],messages:t.mensajes,output_config:{effort:'medium',format:{type:'json_schema',schema:ESQUEMA(t.tipo)}}},{timeout:15000,maxRetries:0});
    const micros=costo(m.usage);if(m.stop_reason!=='end_turn')return{r:null,micros,error:'iaNoResponde'};
    try{const r=JSON.parse(m.content.filter(b=>b.type==='text').map(b=>b.text).join(''));return{r:r&&typeof r==='object'?r:null,micros,error:''}}catch{return{r:null,micros,error:'iaNoResponde'}}
  }catch(e){console.error('ia',e&&e.status,e&&e.message);return{r:null,micros:0,error:motivo(e)}}
}
