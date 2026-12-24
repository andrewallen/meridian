import {useCallback,useLayoutEffect,useRef,useState} from "react";
import {address,fromHash,isGroup,owner,record} from "./routes";

export const visibleMain=()=>Array.from(document.querySelectorAll("main")).find(el=>el.clientHeight>0);
type Visit={id:string;anchor?:string;key:string;previous?:string;top:number;focus?:WeakRef<HTMLElement>};
type Guard=(resume:()=>void)=>void;
function create(id:string,anchor?:string):Visit {
  return {id,anchor,key:crypto.randomUUID(),top:0};
}
const initialAreas={catalogue:"Controls",northbank:"today"};
export function useVisits(masked:boolean){
  const [visit,set]=useState(()=>{const {id,anchor}=fromHash();return create(id,anchor)});
  const current=useRef(visit);
  const first=useRef(true);
  const trail=useRef(new Map<string,Visit>());
  const positions=useRef(new Map<string,number>());
  const [areaPages,setAreaPages]=useState(initialAreas);
  const guardRef=useRef<Guard|null>(null);
  const guard=useCallback((fn:Guard|null)=>{guardRef.current=fn},[]);
  const depart=useCallback((resume:()=>void)=>{
    if(guardRef.current)guardRef.current(resume);
    else resume();
  },[]);
  const show=useCallback((to:Visit,mode:"push"|"pop"|"reset")=>{
    const old=current.current;
    if(mode==="reset"){
      trail.current.clear();
      positions.current.clear();
      setAreaPages(initialAreas);
      guardRef.current=null;
    } else {
      const main=visibleMain();
      old.top=main?.scrollTop??old.top;
      const el=document.activeElement;
      // A portalled preview goes away with navigation. Prefer the actual
      // opener, then the selected row if the preview has already unmounted.
      const opener = el instanceof HTMLElement && main?.contains(el) ? el : main?.querySelector<HTMLElement>(
        '[data-register] [aria-current="true"] [data-record-preview]');
      old.focus=opener ? new WeakRef(opener) : undefined;
      positions.current.set(old.id,old.top);
      if(mode==="push"){
        to.previous=old.key;
        to.top=positions.current.get(to.id)??0;
      }
      if (isGroup(old.id) && !isGroup(to.id)) setAreaPages(pages=>({...pages,catalogue:old.id}));
      if (owner(old.id) && !owner(to.id)) setAreaPages(pages=>({...pages,northbank:old.id}));
    }
    if(mode==="push")history.pushState({visit:to.key},"",address(to.id));
    else history.replaceState({visit:to.key},"",address(to.id));
    trail.current.set(to.key,to);
    if(trail.current.size>80)trail.current.delete(trail.current.keys().next().value!);
    current.current=to;
    set(to);
  },[]);
  const go=useCallback((id:string,anchor?:string)=>{
    if(current.current.id===id){
      const main=visibleMain();
      const target=anchor&&document.getElementById("component-"+anchor.replaceAll(" ","-"));
      if(target){target.scrollIntoView({block:"start"});target.focus({preventScroll:true});}
      else {main?.scrollTo({top:0,behavior:"instant"});main?.focus({preventScroll:true});}
      return;
    }
    depart(()=>show(create(id,anchor),"push"));
  },[show,depart]);
  const reset=useCallback((id:string)=>show(create(id),"reset"),[show]);
  const previous=visit.previous&&trail.current.get(visit.previous);
  const parent=record(visit.id);
  const backId=(previous&&previous.id)||parent?.via||parent?.parent;
  const back=()=>{
    if(previous)history.back();
    // Direct entry has no previous visit. Replace it with the owning
    // destination so Back keeps ascending instead of reopening the child.
    else if(backId)depart(()=>show(create(backId),"pop"));
  };
  useLayoutEffect(()=>{
    const initial=current.current;
    if(!trail.current.size) {
      history.replaceState({visit:initial.key},"",address(initial.id));
      trail.current.set(initial.key,initial);
    }
    if(masked)reset(owner(initial.id)?.id??initial.id);
    function pop(e:PopStateEvent){
      const old=current.current;
      const known=trail.current.get(e.state?.visit);
      const {id,anchor}=fromHash();
      const next=known??create(masked?owner(id)?.id??id:id,anchor);
      if(next===old)return;
      if(guardRef.current&&known&&(old.previous===known.key||known.previous===old.key)){
        // Restore the current history position while the discard decision is open.
        const delta=old.previous===known.key?-1:1;
        const confirm=guardRef.current;
        history.go(-delta);
        confirm(()=>{guardRef.current=null;history.go(delta)});
      }else show(next,"pop");
    }
    window.addEventListener("popstate",pop);
    return ()=>window.removeEventListener("popstate",pop);
  },[show,masked,reset]);
  useLayoutEffect(()=>{
    const main=visibleMain();
    if(!main)return;
    const saved=visit.focus?.deref();
    const el=saved && main.contains(saved) && saved.getClientRects().length ? saved :
      visit.focus && main.querySelector<HTMLElement>('[data-register] [aria-current="true"] [data-record-preview]');
    const target=visit.anchor?document.getElementById("component-"+visit.anchor.replaceAll(" ","-")):null;
    visit.anchor=undefined;
    main.scrollTop=visit.top;
    if(target)target.scrollIntoView({block:"start",behavior:"instant"});
    const restoring=!first.current;
    first.current=false;
    if((restoring||target)&&!document.querySelector("dialog[open]"))(target??(el&&main.contains(el)&&el.getClientRects().length?el:main)).focus({preventScroll:true});
    // The phone's live section label can reduce the available reading height.
    // Retry a clamped return once, without overriding an anchor or a new scroll.
    const initial=main.scrollTop;
    if(target||initial>=visit.top)return;
    const frame=requestAnimationFrame(()=>{
      if(main.scrollTop===initial&&main.clientHeight)main.scrollTop=visit.top;
    });
    return ()=>cancelAnimationFrame(frame);
  },[visit]);
  return {id:visit.id,areaPages,go,backId,back,reset,guard};
}
