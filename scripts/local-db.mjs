import {DatabaseSync} from 'node:sqlite';
export function createDatabase(filename=':memory:'){
 const sql=new DatabaseSync(filename);sql.exec('PRAGMA foreign_keys = ON');
 const adapt=(statement,args=[])=>({bind(...values){return adapt(statement,values);},async first(){return sql.prepare(statement).get(...args)||null;},async all(){return {results:sql.prepare(statement).all(...args)};},async run(){const result=sql.prepare(statement).run(...args);return {success:true,meta:{changes:Number(result.changes)}};}});
 return{sql,prepare:statement=>adapt(statement),async batch(statements){sql.exec('BEGIN');try{const result=[];for(const statement of statements)result.push(await statement.run());sql.exec('COMMIT');return result;}catch(error){sql.exec('ROLLBACK');throw error;}},close:()=>sql.close()};
}
