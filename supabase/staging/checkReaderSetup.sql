-- Preview diagnostic only. Read system catalogs, never message contents.
with required(signature) as (values
 ('room_page(text,text,text,uuid,uuid)'),
 ('room_at_post(text,text,text,uuid,uuid)'),
 ('post_room_once(text,text,text,text,uuid,uuid,text,text,timestamptz,text,uuid,text)'),
 ('reader_relationship(text,text,text,text)'),
 ('reader_conversation(text,text,text,uuid,uuid)')
), checks as (
 select split_part(signature,'(',1) as component,
 case when p.oid is null then 'missing'
      when not has_function_privilege('service_role',p.oid,'execute') then 'service_access_missing'
      when has_function_privilege('anon',p.oid,'execute')
        or has_function_privilege('authenticated',p.oid,'execute') then 'unexpected_access'
      else 'ok' end as status
 from required left join pg_catalog.pg_proc p on p.oid=to_regprocedure('public.'||signature)
 union all
 select 'reader_messages',
 case when c.oid is null then 'missing'
      when not c.relrowsecurity or has_table_privilege('anon',c.oid,'select,insert,update,delete')
        or has_table_privilege('authenticated',c.oid,'select,insert,update,delete') then 'unexpected_access'
      when not has_table_privilege('service_role',c.oid,'select')
        or not has_table_privilege('service_role',c.oid,'insert') then 'service_access_missing'
      when (select count(*) from pg_catalog.pg_attribute a
            where a.attrelid=c.oid and not a.attisdropped
              and a.attname in ('id','sender','recipient','body','request_id','created_at'))<>6 then 'missing_columns'
      else 'ok' end
 from (select to_regclass('public.reader_messages') as id) t
 left join pg_catalog.pg_class c on c.oid=t.id
)
select component,status from checks order by component;
