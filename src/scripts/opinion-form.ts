// Envío del formulario de opiniones con fetch, sin recargar la página.
// La validación del navegador es solo ayuda; el servidor vuelve a validar todo.

declare global {
  interface Window {
    turnstile?: { reset: (el?: string | HTMLElement) => void };
  }
}

const form = document.querySelector<HTMLFormElement>('#opinion-form');

if (form) {
  const status = form.querySelector<HTMLElement>('#form-status')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const mensaje = form.querySelector<HTMLTextAreaElement>('#mensaje')!;
  const mensajeError = form.querySelector<HTMLElement>('#mensaje-error')!;

  const setStatus = (kind: 'ok' | 'error' | '', text: string) => {
    status.dataset.kind = kind;
    status.textContent = text;
  };

  const showMensajeError = (show: boolean) => {
    mensajeError.hidden = !show;
    if (show) mensaje.setAttribute('aria-invalid', 'true');
    else mensaje.removeAttribute('aria-invalid');
  };

  // Validar al salir del campo (si se editó) y limpiar el error mientras se corrige.
  let edited = false;
  mensaje.addEventListener('input', () => {
    edited = true;
    if (mensaje.validity.valid) showMensajeError(false);
  });
  mensaje.addEventListener('blur', () => {
    if (edited) showMensajeError(!mensaje.validity.valid);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setStatus('', '');

    if (!mensaje.validity.valid) {
      showMensajeError(true);
      mensaje.focus();
      return;
    }
    const data = new FormData(form);
    if (!data.get('cf-turnstile-response')) {
      setStatus('error', 'Espera a que termine la verificación anti-bots e inténtalo de nuevo.');
      return;
    }

    button.disabled = true;
    button.textContent = 'Enviando…';
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (res.ok && body.ok) {
        form.reset();
        setStatus('ok', body.message ?? 'Gracias. Tu mensaje llegó al equipo del sitio.');
      } else {
        setStatus('error', body.message ?? 'No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.');
      }
    } catch {
      setStatus('error', 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.');
    } finally {
      window.turnstile?.reset();
      button.disabled = false;
      button.textContent = 'Enviar mensaje';
    }
  });
}

export {};
