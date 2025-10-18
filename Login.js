const adminUsu = "admin"; 
const pinAdmin = "123";   


function entrar() {
    const usu = document.getElementById("user").value.trim();
    const pin = document.getElementById("pin").value.trim();
    const mensajitoEl = document.getElementById("message");

  
    if (usu === adminUsu && pin === pinAdmin) {
        // lo guarda en localStorage como admin
        localStorage.setItem("usuario_actual", JSON.stringify({usuario: adminUsu, rol: "admin"}));
        
        // Muestra mensaje de éxito y redirige
        mensajitoEl.textContent = "¡Bienvenido, Administrador!";
        mensajitoEl.style.color = "green";
        
        // Redirecciona al panel de administración (admin.html)
        window.location.href = "admin.html";
        return;
    }
    
    
    mensajitoEl.textContent = "No se pudo ingresar, vuelva a intentar";
    mensajitoEl.style.color = "red";
    
 
}


