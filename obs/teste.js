'use strict';
const key=new URLSearchParams(location.search).get('k');
if(/^[a-zA-Z0-9]{16}$/.test(key??'')){
  const output=document.querySelector('output');
  async function refresh(){
    try{
      const response=await fetch('../storage/obs-teste-'+key+'.json',{
        credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4500)
      });
      if(!response.ok)return;
      const value=await response.json();
      if(Number.isInteger(value)&&value>=1&&value<=9999){
        output.textContent=String(value);
        output.hidden=false;
      }
    }catch{
      // Uma leitura interrompida mantém o último número da live.
    }finally{setTimeout(refresh,1000)}
  }
  refresh();
}
