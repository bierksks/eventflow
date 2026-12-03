const express=require('express'),cors=require('cors'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),
multer=require('multer'),{DatabaseSync}=require('node:sqlite'),fs=require('fs');
const SECRET=process.env.JWT_SECRET||'eventflow-secret';
fs.mkdirSync('uploads',{recursive:true});
const db=new DatabaseSync(process.env.DB_PATH||'eventflow.db');
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,nome TEXT,email TEXT UNIQUE,senha TEXT);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY,nome TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS locations(id INTEGER PRIMARY KEY,nome TEXT NOT NULL,latitude REAL NOT NULL,longitude REAL NOT NULL,endereco TEXT);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,nome TEXT NOT NULL,descricao TEXT,data TEXT,hora TEXT,preco REAL DEFAULT 0,imagem TEXT,category_id INTEGER,location_id INTEGER);`);
if(!db.prepare('SELECT 1 FROM users').get()){
  db.prepare('INSERT INTO users(nome,email,senha) VALUES(?,?,?)').run('Administrador','admin@eventflow.com',bcrypt.hashSync('123456',10));
  ['Música','Tecnologia','Esporte'].forEach(n=>db.prepare('INSERT INTO categories(nome) VALUES(?)').run(n));
}
const app=express();app.use(cors());app.use(express.json());app.use('/uploads',express.static('uploads'));
const upload=multer({storage:multer.diskStorage({destination:'uploads',filename:(r,f,cb)=>cb(null,Date.now()+'-'+f.originalname.replace(/\s/g,'_'))})});
const auth=(req,res,next)=>{try{req.user=jwt.verify((req.headers.authorization||'').replace('Bearer ',''),SECRET);next()}catch{res.status(401).json({erro:'Não autorizado'})}};
app.post('/auth/login',(req,res)=>{const{email,senha}=req.body;const u=db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if(!u||!bcrypt.compareSync(senha||'',u.senha))return res.status(401).json({erro:'E-mail ou senha inválidos'});
  res.json({token:jwt.sign({id:u.id},SECRET,{expiresIn:'30d'}),user:{id:u.id,nome:u.nome,email:u.email}})});
app.get('/me',auth,(req,res)=>res.json(db.prepare('SELECT id,nome,email FROM users WHERE id=?').get(req.user.id)));
function crud(path,table,cols){
  app.get(path,auth,(q,r)=>r.json(db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all()));
  app.post(path,auth,(q,r)=>{const i=db.prepare(`INSERT INTO ${table}(${cols}) VALUES(${cols.map(()=>'?')})`).run(...cols.map(c=>q.body[c]??null));r.json({id:i.lastInsertRowid})});
  app.put(path+'/:id',auth,(q,r)=>{db.prepare(`UPDATE ${table} SET ${cols.map(c=>c+'=?')} WHERE id=?`).run(...cols.map(c=>q.body[c]??null),q.params.id);r.json({ok:true})});
}
crud('/categories','categories',['nome']);
crud('/locations','locations',['nome','latitude','longitude','endereco']);
const SEL=`SELECT e.*,c.nome categoria,l.nome local,l.latitude,l.longitude,l.endereco FROM events e LEFT JOIN categories c ON c.id=e.category_id LEFT JOIN locations l ON l.id=e.location_id`;
app.get('/events',auth,(q,r)=>{const s=`%${q.query.q||''}%`;r.json(db.prepare(`${SEL} WHERE e.nome LIKE ? OR c.nome LIKE ? ORDER BY e.data`).all(s,s))});
app.get('/events/:id',auth,(q,r)=>r.json(db.prepare(`${SEL} WHERE e.id=?`).get(q.params.id)));
const F=['nome','descricao','data','hora','preco','category_id','location_id'];
app.post('/events',auth,upload.single('imagem'),(q,r)=>{
  const i=db.prepare(`INSERT INTO events(${F},imagem) VALUES(${[...F,1].map(()=>'?')})`).run(...F.map(c=>q.body[c]||null),q.file?'/uploads/'+q.file.filename:null);r.json({id:i.lastInsertRowid})});
app.put('/events/:id',auth,upload.single('imagem'),(q,r)=>{
  db.prepare(`UPDATE events SET ${F.map(c=>c+'=?')} WHERE id=?`).run(...F.map(c=>q.body[c]||null),q.params.id);
  if(q.file)db.prepare('UPDATE events SET imagem=? WHERE id=?').run('/uploads/'+q.file.filename,q.params.id);r.json({ok:true})});
app.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('API rodando'));
