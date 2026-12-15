function Privacy() {
  return (
    <div>
      <h1>Så hanterar vi dina uppgifter</h1>

      <p>
        Den här butiken är ett skolprojekt. Inga riktiga köp görs och inga riktiga betalningar dras.
      </p>

      <h2>Vilka uppgifter vi sparar</h2>
      <ul>
        <li>Namn och e-postadress, för att du ska kunna logga in och se dina ordrar.</li>
        <li>Leveransadress på varje order, för att kunna skicka varorna.</li>
        <li>Om du loggar in med Google: ett id från Google som visar att det är samma konto nästa gång. Vi sparar inget lösenord och ingen token från Google.</li>
      </ul>

      <h2>Vad vi inte gör</h2>
      <ul>
        <li>Vi säljer eller delar inte dina uppgifter med någon.</li>
        <li>Vi sparar inga kortuppgifter. Betalningen sköts av Stripe.</li>
      </ul>

      <h2>Cookies</h2>
      <p>
        Vi använder en cookie som håller dig inloggad i högst 8 timmar. Den går inte att läsa för skript på sidan.
        Vi använder inga cookies för reklam eller spårning.
      </p>
    </div>
  );
}

export default Privacy;
