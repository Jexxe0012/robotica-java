import assert from 'node:assert/strict';

const origin=new URL(process.argv[2]??'https://miaubit.aventuras-miaubit.workers.dev');
assert.equal(origin.protocol,'https:','Usa el origen HTTPS del despliegue.');
assert.equal(origin.href,origin.origin+'/','Indica solo el origen, sin rutas ni parámetros.');
assert.equal(origin.username+origin.password,'','No incluyas credenciales en la URL.');
async function request(path,expected){
  const response=await fetch(new URL(path,origin),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
  assert.equal(response.status,expected,path+': estado HTTP inesperado');
  return response;
}
const [health,config,progress,projects,page]=await Promise.all([
  request('/api/health',200),request('/api/auth/config',200),
  request('/api/progress',401),request('/api/projects',401),request('/',200),
]);
for(const response of [health,config,progress,projects]){
  assert.match(response.headers.get('content-type')??'',/application\/json/);
  assert.equal(response.headers.get('cache-control'),'no-store');
}
assert.deepEqual(await health.json(),{status:'ok'});
const auth=await config.json();
assert.equal(auth.provider,'clerk');assert.equal(auth.configured,true);
assert.ok(auth.publishableKey?.startsWith('pk_'),'Clerk debe tener su clave pública configurada.');
assert.equal('secretKey' in auth,false);
const html=await page.text();
assert.match(html,/Las aventuras de Miaubit/);assert.match(html,/miaubit-mark\.png/);
assert.match(html,/Modo Historia/);assert.match(html,/Modo Proyecto/);
assert.match(html,/Logros/);
const mark=await request('/assets/miaubit-mark.png',200);
assert.match(mark.headers.get('content-type')??'',/image\/png/);
assert.ok((await mark.arrayBuffer()).byteLength>0);
console.log('PASS: '+origin.origin+' · API y esquema disponibles, Clerk configurado, datos privados protegidos y entrada actual publicada.');
console.log('Clerk: '+(auth.publishableKey.startsWith('pk_test_')?'instancia de desarrollo (pruebas).':'instancia de producción (revisar acceso real con los proveedores).'));
console.log('Esta comprobación no inicia sesión ni escribe datos; el acceso social y la recuperación entre dispositivos requieren una prueba con cuenta.');
