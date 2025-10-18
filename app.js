// 1. Nombre de la base
const DB_NAME = 'tiendita-morris';

// 2. Tabla / objectStore
const STORE = 'productos';

// 3. Versión (sube +1 si modificas esquema)
const VERSION = 1;

// 4. Selector del contenedor donde se pintarán los productos
const LISTA_SELECTOR = '#contenedor';

/* ==========================================================
   VARIABLES GLOBALES (NO TOCAR)
   ========================================================== */
let db;
let editId = null;
const listaEl = document.querySelector(LISTA_SELECTOR);

/* ==========================================================
   1. ABRIR / CREAR BASE (NO TOCAR)
   ========================================================== */
async function abrirDB() {
  db = await idb.openDB(DB_NAME, VERSION, {
    upgrade(db, oldV, newV, tx) {
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        store.createIndex('idx_nombre', 'nombre', { unique: false });
      }
    }
  });
}

/* ==========================================================
   2. CRUD BÁSICO (NO TOCAR)
   ========================================================== */
async function crearRegistro(datos) {
  const tx = db.transaction(STORE, 'readwrite');
  const id = await tx.store.add(datos);
  await tx.done;
  return id;
}

async function leerTodos() {
  const tx = db.transaction(STORE, 'readonly');
  const items = await tx.store.getAll();
  await tx.done;
  return items;
}

async function leerPorId(id) {
  const tx = db.transaction(STORE, 'readonly');
  const reg = await tx.store.get(id);
  await tx.done;
  return reg;
}

async function actualizarRegistro(datos) {
  const tx = db.transaction(STORE, 'readwrite');
  await tx.store.put(datos);
  await tx.done;
}

async function borrarRegistro(id) {
  const tx = db.transaction(STORE, 'readwrite');
  await tx.store.delete(id);
  await tx.done;
}

/* ==========================================================
   3. PINTAR LISTA (MODIFICAR)
   ========================================================== */
async function pintarLista() {
  const productos = await leerTodos();
  listaEl.innerHTML = '';
  // Recorro la lista de productos uno a uno
  productos.forEach(prod => {
    // y la tarjeta va a mostrar el producto en si
    const card = document.createElement('div');
    card.className = 'card';
    //---ESTA PARTE SOLO LA PUEDE HACER EL ADMIN---//
    // Aquí meto toda la información del producto en la tarjeta
    // la imagen ,el nombre, la descripción y el precio 
    card.innerHTML = `
      <img src="${prod.imagen || './img/default.png'}" alt="${prod.nombre}" onerror="this.onerror=null;this.src='./img/default.png';">
      <h3>${prod.nombre}</h3>
      <p>${prod.descripcion || ''}</p>
      <p class="precio">₡${Number(prod.precio).toLocaleString()}</p>
    `;
    //este es el botoncito que nos permite editar
    const btnEdit = document.createElement('button');
    btnEdit.textContent = 'Editar';
    btnEdit.className = 'btn-editar'; // esd para poderlos editar en css
    btnEdit.onclick = () => cargarFormulario(prod);

    //y el otro botoncito que nos permite borrar
    const btnDel = document.createElement('button');
    btnDel.textContent = 'Borrar';
    btnDel.className = 'btn-borrar'; // lo mismo que el otro
    btnDel.onclick = async () => {
        
      // si se confirma se borra
      if (confirm(`¿Borrar "${prod.nombre}"?`)) {
        await borrarRegistro(prod.id);
        await pintarLista();
      }
    };
    // aquí creo un contenedor para los botones, que es como una cajita para guardarlos
    const actions = document.createElement('div');
    actions.className = 'actions';

    // agrego dentro de la cajita van a ir los botones
    actions.append(btnEdit, btnDel);
    // y ese contenedor va dentro de la tarjeta
    card.appendChild(actions);

    // y por último,se agrego toda la tarjeta  a la lista en la página
    listaEl.appendChild(card);
  });
}

/* ==========================================================
   4. FORMULARIO (MODIFICAR)
   ========================================================== */
const btnEnvio = document.querySelector('#btnGuardar'); 
const formulario = document.querySelector('#formaddproductito'); 
const campos = {
  nombre: document.querySelector('#prodNombre'),
  precio: document.querySelector('#prodPrecio'),
  imagen: document.querySelector('#prodImagen'),
  descripcion: document.querySelector('#prodDesc')
};

/* ==========================================================
   5. CARGAR FORMULARIO EN EDICIÓN (NO TOCAR)
   ========================================================== */
function cargarFormulario(prod) {
  editId = prod.id;
  campos.nombre.value = prod.nombre || '';
  campos.precio.value = prod.precio || '';
  campos.imagen.value = prod.imagen || '';
  campos.descripcion.value = prod.descripcion || '';
  btnEnvio.textContent = 'Guardar cambios';
}

 //sirve para saber si el usuario es admin o no y dejarlo entrar a la pagina de admin
window.addEventListener('DOMContentLoaded', async () => {
  // ayuda a saber si el usuario es admin o no
  const usuarioActualJSON = localStorage.getItem("usuario_actual");
  let esAdmin = false;
  // usamos un if que si es admin nos deja pasar
  if (usuarioActualJSON) {
    try {
      const usuarioActual = JSON.parse(usuarioActualJSON);
      if (usuarioActual.rol === "admin") {
        esAdmin = true;
      }
    } catch (e) {
      console.error("Error al leer datos de usuario:", e);
    }
  }

  // sirve para saber si estamos en la pagina de admin
  const esPaginaAdmin = document.querySelector('#formaddproductito');

  if (esPaginaAdmin && !esAdmin) {
    // Si no es un admin y entra a la pagina de admin se va a bloquear y mandar al index
    alert("Acceso no autorizado. Inicie sesión como administrador.");
    window.location.href = "index.html"; // Redirige a la página de login
    return; 
  }

  // Abrimos la base de datos para cualquier usuario que no fue bloqueado
  await abrirDB();

  // Si es la página de admin
  if (esPaginaAdmin) {
    // Muestra la lista de productos en el admin
    if (listaEl) { 
      await pintarLista();
    }

    const formaddproductito = document.querySelector('#formaddproductito');
    if (formaddproductito) {
      formaddproductito.addEventListener('submit', async e => {
        e.preventDefault();

        const datos = {
          nombre: document.getElementById('prodNombre').value.trim(),
          precio: Number(document.getElementById('prodPrecio').value),
          imagen: document.getElementById('prodImagen').value.trim(),
          descripcion: document.getElementById('prodDesc').value.trim()
        };

        // Puede editar y guardar a la vez 
        if (editId !== null) { 
          datos.id = editId;
          await actualizarRegistro(datos);
          editId = null;
          document.getElementById('btnGuardar').textContent = 'Añadir productos';
        } else {
          await crearRegistro(datos);
        }

        formaddproductito.reset();
        await pintarLista(); 
      });
    }

    // es el formulario que borra los productitos
    const formborrar = document.querySelector('#formborrar');
    //este lo que hace es buscar en la lista y ver si dentro del contenedor esta ese producto y pregunta si se quiere borrar
    if (formborrar) {
      formborrar.addEventListener('submit', async e => {
        e.preventDefault();

        const nombre = document.getElementById('deleteprodNombre').value.trim();
        const todos = await leerTodos();
        const prod = todos.find(p => p.nombre === nombre);

        if (!prod) return alert('Producto no encontrado. Debe ingresar el nombre EXACTO para eliminar.');

        if (confirm(`¿Borrar "${prod.nombre}"?`)) {
          await borrarRegistro(prod.id);
          formborrar.reset();
          await pintarLista();
        }
      });
    }
  }

    //catalogo de productos para usuarios normales
  if (location.pathname.includes('catalogo.html') || location.pathname.includes('catalogo')) {
    if (!esPaginaAdmin) { 
      const productos = await leerTodos(); // traemos todos los productos de la DB
      const cont = document.getElementById('contenedor'); // contenedor donde se pintan
      const buscador = document.getElementById('buscador'); // input de búsqueda
      const btnBuscar = document.getElementById('btnBuscar'); // botón de búsqueda

      // nos permite que muestre los productos en el catálogo al cargar la página
      if (cont) { 
        cont.innerHTML = '';
        productos.forEach(p => {
          cont.innerHTML += `
            <div class="card">
              <img src="${p.imagen || './img/default.png'}" alt="${p.nombre}" onerror="this.onerror=null;this.src='./img/default.png';">
              <h3>${p.nombre}</h3>
              <p>${p.descripcion || ''}</p>
              <p class="precio">₡${Number(p.precio).toLocaleString()}</p>
              <button>Comprar</button>
            </div>
          `;
        });
      }

      //función para pintar catálogo filtrado 
      async function pintarCatalogo(productosMostrar) {
        // limpia contenedor antes de pintar los productos
        cont.innerHTML = '';
        // recorre los productos que recibe y los muestra en pantalla
        productosMostrar.forEach(p => {
          cont.innerHTML += `
            <div class="card">
              <img src="${p.imagen || './img/default.png'}" alt="${p.nombre}" onerror="this.onerror=null;this.src='./img/default.png';">
              <h3>${p.nombre}</h3>
              <p>${p.descripcion || ''}</p>
              <p class="precio">₡${Number(p.precio).toLocaleString()}</p>
              <button>Comprar</button>
            </div>
          `;
        });
      }

      //función para buscar productos
      async function buscarProducto() {
        const texto = buscador.value.trim().toLowerCase(); // obtenemos texto escrito en minúsculas
        const todos = await leerTodos(); // traemos todos los productos de la DB
        const filtrados = todos.filter(p => p.nombre.toLowerCase().includes(texto)); // filtramos por nombre

        if (filtrados.length === 0) {
          // si no hay coincidencias se muestra el mensaje 
          cont.innerHTML = '<p>No se encontraron productos.</p>';
          return;
        }

        // mostramos solo los filtrados, o sea el que la persona buscó
        await pintarCatalogo(filtrados);
      }

      //Para que sirva el buscar tanto con el botón como con la tecla enter
      btnBuscar.addEventListener('click', buscarProducto); // al hacer clic en el botón
      buscador.addEventListener('keypress', e => {          // al presionar Enter
        if (e.key === 'Enter') buscarProducto();
      });
   
    }
  }
});
