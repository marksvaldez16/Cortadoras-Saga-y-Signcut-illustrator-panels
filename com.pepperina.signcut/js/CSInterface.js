/* CSInterface minimo para CEP - solo lo que usa el panel Saga Standard */
function CSInterface() {}

CSInterface.prototype.evalScript = function (script, callback) {
    if (callback === undefined || callback === null) {
        callback = function () {};
    }
    // El puente interno de CEP ejecuta el .jsx y devuelve el resultado como string
    window.__adobe_cep__.evalScript(script, callback);
};

CSInterface.prototype.getSystemPath = function (pathType) {
    return window.__adobe_cep__.getSystemPath(pathType);
};