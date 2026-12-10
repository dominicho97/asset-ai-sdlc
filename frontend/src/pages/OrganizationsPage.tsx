import {flushSync} from 'react-dom';
import {useState} from 'react';
import {Link,useParams,useNavigate} from 'react-router-dom';
import {useQuery,useQueryClient,keepPreviousData} from '@tanstack/react-query';
import {useReactTable,getCoreRowModel,flexRender,type ColumnDef} from '@tanstack/react-table';
import {api,ApiError} from '../lib/api';
import type {Organization} from '../lib/contracts';
import {OrganizationForm} from '../components/OrganizationForm';
import {DeleteDialog} from '../components/DeleteDialog';
export function OrganizationsPage(){
  const {id}=useParams();const navigate=useNavigate();const cache=useQueryClient();const [q,setQ]=useState('');const [sort,setSort]=useState('name');const [direction,setDirection]=useState('asc');const [edit,setEdit]=useState<Organization|null|undefined>();const [remove,setRemove]=useState<Organization>();
  const list=useQuery({queryKey:['organizations',q,sort,direction],queryFn:()=>api<{items:Organization[],total:number}>(`/organizations?${new URLSearchParams({q,sort,direction})}`),placeholderData:keepPreviousData,enabled:!id});
  const detail=useQuery({queryKey:['organizations',id],queryFn:()=>api<{item:Organization}>(`/organizations/${id}`),enabled:!!id});
  const update=()=>{void cache.invalidateQueries();setEdit(undefined);setRemove(undefined);};
  function toggle(field:string){if(sort===field)setDirection(direction==='asc'?'desc':'asc');else{setSort(field);setDirection('asc');}}
  const columns:ColumnDef<Organization>[]=[...['name','website','industry'].map(field=>({accessorKey:field,header:()=> <button onClick={()=>toggle(field)}>{field[0].toUpperCase()+field.slice(1)} {sort===field?(direction==='asc'?'↑':'↓'):''}</button>,cell:({row}:{row:{original:Organization}})=>field==='name'?<Link to={`/organizations/${row.original.id}`}>{row.original.name}</Link>:row.original[field as keyof Organization] as string||'—'})),{id:'actions',header:'Actions',cell:({row})=><div className="actions"><button onClick={()=>setEdit(row.original)}>Edit</button><button onClick={()=>setRemove(row.original)}>Delete</button></div>}];
  const table=useReactTable({data:list.data?.items||[],columns,getCoreRowModel:getCoreRowModel()});const current=id?detail:list;
  return <><div className="page-heading"><div><p className="eyebrow">Your relationships</p><h1>{id?detail.data?.item.name||'Organization':'Organizations'}</h1></div>{!id&&<button className="primary" onClick={()=>setEdit(null)}>Add organization</button>}</div>
  {current.isLoading?<section role="status">Loading organizations…</section>:current.error?<section role="alert"><h2>{current.error instanceof ApiError&&current.error.status===404?'Organization not found':'API unavailable'}</h2><p>{current.error.message}</p><button onClick={()=>current.refetch()}>Try again</button></section>:id&&detail.data?<section><Link to="/organizations">All organizations</Link><dl>{['website','industry','notes'].map(field=><div key={field}><dt>{field[0].toUpperCase()+field.slice(1)}</dt><dd>{detail.data.item[field as keyof Organization] as string||'—'}</dd></div>)}</dl><div className="actions"><button onClick={()=>setEdit(detail.data.item)}>Edit organization</button><button onClick={()=>setRemove(detail.data.item)}>Delete organization</button></div><h2>Contacts</h2>{detail.data.item.contacts?.length?<ul>{detail.data.item.contacts.map(contact=><li key={contact.id}><Link to={'/contacts/'+contact.id}>{contact.name}</Link></li>)}</ul>:<p>No linked contacts yet.</p>}<h2>Deals</h2><p>No linked deals yet.</p></section>:<section><label className="search">Search organizations<input type="search" value={q} onChange={event=>setQ(event.target.value)} placeholder="Name, website or industry"/></label>{list.data?.total?<><p>{list.data.total} organizations</p><table><thead>{table.getHeaderGroups().map(group=><tr key={group.id}>{group.headers.map(header=><th key={header.id} scope="col" aria-sort={header.column.id===sort?direction==='asc'?'ascending':'descending':undefined}>{flexRender(header.column.columnDef.header,header.getContext())}</th>)}</tr>)}</thead><tbody>{table.getRowModel().rows.map(row=><tr key={row.id}>{row.getVisibleCells().map(cell=><td key={cell.id}>{flexRender(cell.column.columnDef.cell,cell.getContext())}</td>)}</tr>)}</tbody></table></>:<div><h2>{q?'No matching organizations':'No organizations yet'}</h2><p>{q?'Try another search.':'Add your first company to start building relationships.'}</p><button onClick={()=>q?setQ(''):setEdit(null)}>{q?'Clear search':'Add organization'}</button></div>}</section>}
  {edit!==undefined&&<OrganizationForm item={edit||undefined} onClose={()=>setEdit(undefined)} onSaved={update}/>}{remove&&<DeleteDialog resource="organizations" id={remove.id} name={remove.name} onClose={()=>setRemove(undefined)} onDeleted={()=>{flushSync(()=>{if(id)navigate('/organizations');setRemove(undefined);});if(id)cache.removeQueries({queryKey:['organizations',id],exact:true});void cache.invalidateQueries();}}/>}</>;
}




