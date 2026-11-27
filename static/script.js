const formulario = document.getElementById("formulario");
const inputImagen = document.getElementById("imagen");

const nombreArchivo = document.getElementById("nombreArchivo");
const previewContainer = document.getElementById("previewContainer");
const preview = document.getElementById("preview");

const btnProcesar = document.getElementById("btnProcesar");
const textoBoton = document.getElementById("textoBoton");

const mensaje = document.getElementById("mensaje");
const resultados = document.getElementById("resultados");

let urlPrevia = null;


// ----------------------------------
// SELECCIÓN DE IMAGEN
// ----------------------------------

inputImagen.addEventListener("change", function () {

    const archivo = this.files[0];

    ocultarMensaje();

    if (urlPrevia) {
        URL.revokeObjectURL(urlPrevia);
        urlPrevia = null;
    }

    if (!archivo) {
        nombreArchivo.textContent = "Ningún archivo seleccionado";
        previewContainer.hidden = true;
        preview.removeAttribute("src");
        return;
    }

    const extension = archivo.name
        .split(".")
        .pop()
        .toLowerCase();

    const permitidas = ["jpg", "jpeg", "png"];

    if (!permitidas.includes(extension)) {

        mostrarMensaje(
            "Solo se permiten imágenes JPG, JPEG y PNG.",
            "error"
        );

        this.value = "";
        nombreArchivo.textContent = "Ningún archivo seleccionado";
        previewContainer.hidden = true;

        return;
    }

    if (archivo.size > 10 * 1024 * 1024) {

        mostrarMensaje(
            "El archivo supera el límite de 10 MB.",
            "error"
        );

        this.value = "";
        nombreArchivo.textContent = "Ningún archivo seleccionado";
        previewContainer.hidden = true;

        return;
    }

    nombreArchivo.textContent = archivo.name;

    urlPrevia = URL.createObjectURL(archivo);

    preview.src = urlPrevia;
    previewContainer.hidden = false;

    resultados.hidden = true;
});


// ----------------------------------
// ENVÍO DEL FORMULARIO
// ----------------------------------

formulario.addEventListener("submit", async function (evento) {

    evento.preventDefault();

    const archivo = inputImagen.files[0];

    if (!archivo) {

        mostrarMensaje(
            "Debes seleccionar una radiografía.",
            "error"
        );

        return;
    }

    const extension = archivo.name
        .split(".")
        .pop()
        .toLowerCase();

    if (!["jpg", "jpeg", "png"].includes(extension)) {

        mostrarMensaje(
            "Formato no permitido.",
            "error"
        );

        return;
    }

    if (archivo.size > 10 * 1024 * 1024) {

        mostrarMensaje(
            "El archivo supera el límite de 10 MB.",
            "error"
        );

        return;
    }

    const datos = new FormData();

    datos.append("imagen", archivo);

    datos.append(
        "metodo",
        document.getElementById("metodo").value
    );

    btnProcesar.disabled = true;
    textoBoton.textContent = "PROCESANDO IMAGEN...";

    ocultarMensaje();
    resultados.hidden = true;

    try {

        const respuesta = await fetch("/procesar", {
            method: "POST",
            body: datos
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.success) {

            throw new Error(
                resultado.error || "No se pudo procesar la imagen."
            );
        }

        mostrarResultados(resultado.datos);

        mostrarMensaje(
            resultado.mensaje,
            "exito"
        );

    } catch (error) {

        console.error("Error:", error);

        mostrarMensaje(
            error.message || "No se pudo conectar con el servidor.",
            "error"
        );

    } finally {

        btnProcesar.disabled = false;
        textoBoton.textContent = "EJECUTAR ANÁLISIS";

    }

});


// ----------------------------------
// MOSTRAR MENSAJES
// ----------------------------------

function mostrarMensaje(texto, tipo) {

    mensaje.textContent = texto;
    mensaje.className = "mensaje " + tipo;
    mensaje.hidden = false;

}


function ocultarMensaje() {

    mensaje.hidden = true;
    mensaje.textContent = "";

    mensaje.className = "mensaje";

}


// ----------------------------------
// MOSTRAR RESULTADOS
// ----------------------------------

function mostrarResultados(datos) {

    resultados.hidden = false;

    const version = Date.now();

    document.getElementById("imagenOriginal").src =
        datos.url_original + "?v=" + version;

    document.getElementById("imagenProcesada").src =
        datos.url_procesada + "?v=" + version;


    // INFORMACIÓN DEL ARCHIVO

    const informacion = document.getElementById(
        "informacionArchivo"
    );

    informacion.replaceChildren();

    const campos = [
        ["Archivo", datos.archivo],
        ["Formato", datos.tipo],
        ["Dimensiones", `${datos.ancho} × ${datos.alto} píxeles`],
        ["Método", datos.metodo.toUpperCase()]
    ];

    campos.forEach(([etiqueta, valor]) => {

        const linea = document.createElement("div");

        const titulo = document.createElement("strong");
        titulo.textContent = etiqueta + ": ";

        const contenido = document.createElement("span");
        contenido.textContent = valor;

        linea.appendChild(titulo);
        linea.appendChild(contenido);

        informacion.appendChild(linea);

    });


    // ESTADÍSTICAS

    const estadisticas = document.getElementById(
        "estadisticas"
    );

    estadisticas.replaceChildren();

    const valores = [

        ["Media original", datos.media_original],

        ["Desviación original", datos.desviacion_original],

        ["Media procesada", datos.media_procesada],

        ["Desviación procesada", datos.desviacion_procesada],

        ["Píxeles modificados", datos.porcentaje_modificado + "%"],

        ["Componentes conectados", datos.cantidad_objetos]

    ];

    valores.forEach(([etiqueta, valor]) => {

        const tarjeta = document.createElement("div");
        tarjeta.className = "estadistica";

        const nombre = document.createElement("span");
        nombre.textContent = etiqueta;

        const resultado = document.createElement("strong");
        resultado.textContent = valor;

        tarjeta.appendChild(nombre);
        tarjeta.appendChild(resultado);

        estadisticas.appendChild(tarjeta);

    });


    // HISTOGRAMA

    dibujarHistograma(datos.histograma);

    resultados.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


// ----------------------------------
// DIBUJAR HISTOGRAMA
// ----------------------------------

function dibujarHistograma(datos) {

    const canvas = document.getElementById("histograma");
    const contexto = canvas.getContext("2d");

    const ancho = canvas.width;
    const alto = canvas.height;

    contexto.clearRect(0, 0, ancho, alto);

    contexto.fillStyle = "#18192a";
    contexto.fillRect(0, 0, ancho, alto);

    const maximo = Math.max(...datos, 1);
    const anchoBarra = ancho / datos.length;

    contexto.fillStyle = "#a855f7";

    datos.forEach((valor, indice) => {

        const altura = (valor / maximo) * (alto - 35);

        contexto.fillRect(
            indice * anchoBarra,
            alto - altura,
            Math.max(1, anchoBarra),
            altura
        );

    });

    contexto.strokeStyle = "#777389";
    contexto.beginPath();
    contexto.moveTo(0, alto - 1);
    contexto.lineTo(ancho, alto - 1);
    contexto.stroke();

}


// Liberar la vista previa al abandonar la página
window.addEventListener("beforeunload", function () {

    if (urlPrevia) {
        URL.revokeObjectURL(urlPrevia);
    }

});
