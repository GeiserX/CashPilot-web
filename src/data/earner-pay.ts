// "How much does <provider> pay?": what each provider publishes about pay,
// with the page it says it on and the day we read it. Hand-kept, because no
// catalog field holds a rate. Every line is the provider's own published term,
// never an earnings figure from anyone, ours included. An example is only
// arithmetic on a published rate, and the page labels it so.
//
// To refresh: read every `url` again, fix what changed, and move `readOn`.
// English and Spanish only, like the provider pages.

export interface PayText {
  en: string;
  es: string;
}

export interface PayFact extends PayText {
  url: string;
}

export interface ProviderPay {
  /** The day every `url` below was read, ISO date. */
  readOn: string;
  /** Whether the provider publishes a rate (money per GB, per TB, per hour). */
  publishesRate: boolean;
  /** One or two sentences that answer the question. */
  answer: PayText;
  /** What the provider publishes: rate, conversion, minimum, methods, fees, timing, referee bonus. */
  terms: PayFact[];
  /** What the provider says changes what you get. */
  factors: PayFact[];
  /** Arithmetic on a published rate or fee, labelled as an example on the page. */
  example?: PayText;
}

const HG = "https://support.honeygain.com/hc/en-us/articles/";

export const earnerPay: Record<string, ProviderPay> = {
  honeygain: {
    readOn: "2026-12-09",
    publishesRate: false,
    answer: {
      en: "Honeygain publishes no fixed rate per GB or per hour for normal sharing. Its help centre says how much a device shares depends on what Honeygain's partners need, where you are and your device.",
      es: "Honeygain no publica una tarifa fija por GB ni por hora para el uso compartido normal. Su centro de ayuda dice que lo que comparte cada dispositivo depende de lo que necesitan sus socios, de dónde estás y de tu dispositivo.",
    },
    terms: [
      {
        en: "You collect credits for every megabyte you share, and 10,000 credits are worth $10.",
        es: "Ganas créditos por cada megabyte que compartes, y 10.000 créditos valen 10 $.",
        url: "https://www.honeygain.com/honeygain-payout/",
      },
      {
        en: "The minimum payout is $20 (20,000 credits) in Honeygain mode, to PayPal through Tipalti or as JumpTask credits. In JumpTask mode it is $0.50, and the first payout needs $1.",
        es: "El pago mínimo es de 20 $ (20.000 créditos) en el modo Honeygain, a PayPal mediante Tipalti o en créditos de JumpTask. En el modo JumpTask es de 0,50 $, y el primer pago necesita 1 $.",
        url: `${HG}30688405604252-What-is-the-minimum-payout-threshold`,
      },
      {
        en: "Tipalti charges a flat fee of 2.02 per PayPal payout (in USD or EUR). Choosing a currency other than USD adds a conversion fee.",
        es: "Tipalti cobra una comisión fija de 2,02 por cada pago a PayPal (en USD o EUR). Elegir una moneda distinta del USD añade una comisión de cambio.",
        url: `${HG}30688387290268-What-are-the-payout-fees`,
      },
      {
        en: "A PayPal payout arrives 2 to 3 business days after you finish the Tipalti registration.",
        es: "Un pago a PayPal llega en un plazo de 2 a 3 días hábiles tras completar el registro en Tipalti.",
        url: `${HG}30688365428636-How-to-request-a-payout`,
      },
      {
        en: "Earnings stay valid for 24 months after they reach $20. Credits expire 6 months after the last day you shared.",
        es: "Las ganancias siguen siendo válidas 24 meses después de llegar a 20 $. Los créditos caducan 6 meses después del último día en que compartiste.",
        url: "https://www.honeygain.com/terms-of-use/",
      },
      {
        en: "Content Delivery pays 6 credits an hour while it is active, but only on Windows and macOS, so not in Docker.",
        es: "Content Delivery paga 6 créditos por hora mientras está activo, pero solo en Windows y macOS, así que no en Docker.",
        url: `${HG}30688572550556-What-is-Content-Delivery`,
      },
      {
        en: "A new user who signs up with a referral link gets $3 in credits.",
        es: "Quien se registra con un enlace de referido recibe 3 $ en créditos.",
        url: `${HG}30688568271004-How-do-referrals-work`,
      },
    ],
    factors: [
      {
        en: "Demand in your country, and how many other users share there at the same time.",
        es: "La demanda en tu país y cuántos otros usuarios comparten allí al mismo tiempo.",
        url: `${HG}30688341894428-How-to-increase-earnings`,
      },
      {
        en: "Partner demand, season and events, your device and the quality of your connection.",
        es: "La demanda de los socios, la época del año y los eventos, tu dispositivo y la calidad de tu conexión.",
        url: `${HG}30688325839644-Why-do-my-earnings-change`,
      },
      {
        en: "Up to 10 devices per account, and one device per network (IP).",
        es: "Hasta 10 dispositivos por cuenta y un dispositivo por red (IP).",
        url: `${HG}30688346556956-How-many-devices-can-I-use-and-how-do-I-manage-them`,
      },
      {
        en: "Data center IPs and IPv6 are refused.",
        es: "Rechaza las IP de centro de datos e IPv6.",
        url: `${HG}30688462743068-Error-Unusable-network`,
      },
      {
        en: "A VPN is not allowed and can get the account suspended.",
        es: "No permite VPN, y usar una puede hacer que suspendan la cuenta.",
        url: `${HG}30688484350492-Does-Honeygain-work-with-VPNs`,
      },
    ],
    example: {
      en: "A $20 PayPal payout arrives as $17.98 after Tipalti's $2.02 fee.",
      es: "Un pago de 20 $ a PayPal llega como 17,98 $ tras la comisión de 2,02 $ de Tipalti.",
    },
  },

  storj: {
    readOn: "2026-12-09",
    publishesRate: true,
    answer: {
      en: "Since 1 September 2026 Storj pays node operators $1.35 per TB stored per month, $1.00 per TB of customer egress and $1.00 per TB of repair and audit traffic, in USDC.",
      es: "Desde el 1 de septiembre de 2026, Storj paga a los operadores de nodos 1,35 $ por TB almacenado al mes, 1,00 $ por TB de salida a clientes y 1,00 $ por TB de tráfico de reparación y auditoría, en USDC.",
    },
    terms: [
      {
        en: "Storj does not pay for garbage data or for anything not in its list of rates, and it can change the rates at any time.",
        es: "Storj no paga por datos basura ni por nada que no esté en su lista de tarifas, y puede cambiar las tarifas en cualquier momento.",
        url: "https://www.storj.io/legal/supplier-terms-conditions/",
      },
      {
        en: "Earnings are counted in US dollars and paid in USDC on Ethereum to a wallet address you give. Storj no longer pays in STORJ tokens.",
        es: "Las ganancias se cuentan en dólares y se pagan en USDC en Ethereum a la dirección de cartera que indiques. Storj ya no paga en tokens STORJ.",
        url: "https://storj.dev/node/payouts",
      },
      {
        en: "Storj pays a wallet only when the transaction fee is at most 25% of the payout. A smaller balance rolls over to the next month.",
        es: "Storj solo paga a una cartera cuando la comisión de la transacción es como mucho el 25 % del pago. Un saldo menor pasa al mes siguiente.",
        url: "https://storj.dev/node/payouts",
      },
      {
        en: "Payouts go out once a month, in the first two weeks after the month they pay for.",
        es: "Los pagos salen una vez al mes, en las dos primeras semanas después del mes correspondiente.",
        url: "https://storj.dev/node/faq/low-payouts",
      },
      {
        en: "Storj holds back 75% of earnings in months 1 to 3, 50% in months 4 to 6 and 25% in months 7 to 9. Half of it comes back in month 16, and the rest when the node exits gracefully.",
        es: "Storj retiene el 75 % de las ganancias en los meses 1 a 3, el 50 % en los meses 4 a 6 y el 25 % en los meses 7 a 9. La mitad vuelve en el mes 16, y el resto cuando el nodo sale de forma ordenada.",
        url: "https://storj.dev/node/faq/held-back-amount",
      },
      {
        en: "You need no Storj account to run a node.",
        es: "No necesitas una cuenta de Storj para tener un nodo.",
        url: "https://storj.dev/node/faq/is-account-required",
      },
    ],
    factors: [
      {
        en: "Real customer traffic. Storj guarantees no amount of data.",
        es: "El tráfico real de los clientes. Storj no garantiza ninguna cantidad de datos.",
        url: "https://storj.dev/node/faq/low-payouts",
      },
      {
        en: "New nodes get little data while they are vetted. After that, Storj prefers nodes with better throughput, latency, reliability, uptime and location.",
        es: "Los nodos nuevos reciben pocos datos mientras se verifican. Después, Storj prefiere nodos con mejor caudal, latencia, fiabilidad, disponibilidad y ubicación.",
        url: "https://storj.dev/node/faq/storing-more-data",
      },
      {
        en: "One node per IP address. The terms forbid more than one node behind the same IP.",
        es: "Un nodo por dirección IP. Las condiciones prohíben más de un nodo detrás de la misma IP.",
        url: "https://www.storj.io/legal/supplier-terms-conditions/",
      },
      {
        en: "At least 500 GB of free space (2 TB recommended) and at least 99.3% uptime a month.",
        es: "Al menos 500 GB libres (se recomiendan 2 TB) y al menos un 99,3 % de disponibilidad al mes.",
        url: "https://storj.dev/node/get-started/prerequisites",
      },
    ],
    example: {
      en: "A node that stores 1 TB for a whole month and sends 0.5 TB to customers would earn $1.35 + $0.50 = $1.85 at these rates, before any held-back amount. This is arithmetic on the published rates, not a forecast.",
      es: "Un nodo que almacena 1 TB durante un mes entero y envía 0,5 TB a clientes ganaría 1,35 $ + 0,50 $ = 1,85 $ con estas tarifas, antes de cualquier retención. Es un cálculo con las tarifas publicadas, no una previsión.",
    },
  },

  packetstream: {
    readOn: "2026-12-09",
    publishesRate: true,
    answer: {
      en: "PacketStream pays $0.10 per GB of eligible traffic routed through your connection, before its cashout fee.",
      es: "PacketStream paga 0,10 $ por GB de tráfico válido que pasa por tu conexión, antes de su comisión de retiro.",
    },
    terms: [
      {
        en: "Each routed GB adds $0.10 to a balance in US dollars. There are no points to convert.",
        es: "Cada GB enrutado suma 0,10 $ a un saldo en dólares. No hay puntos que convertir.",
        url: "https://packetstream.io/share-bandwidth/",
      },
      {
        en: "A cashout needs at least $5 of eligible balance.",
        es: "Un retiro necesita al menos 5 $ de saldo válido.",
        url: "https://packetstream.io/terms-of-service/",
      },
      {
        en: "Payouts are in US dollars through PayPal only. PacketStream takes a 3% cashout fee, and PayPal may charge more.",
        es: "Los pagos son en dólares y solo por PayPal. PacketStream cobra una comisión de retiro del 3 %, y PayPal puede cobrar más.",
        url: "https://packetstream.io/faq/",
      },
      {
        en: "Payouts are processed within a week. The first cashout opens 7 days after you start sharing.",
        es: "Los pagos se procesan en una semana. El primer retiro se abre 7 días después de empezar a compartir.",
        url: "https://packetstream.io/share-bandwidth/",
      },
    ],
    factors: [
      {
        en: "How much traffic goes through your connection. PacketStream guarantees no amount.",
        es: "Cuánto tráfico pasa por tu conexión. PacketStream no garantiza ninguna cantidad.",
        url: "https://packetstream.io/terms-of-service/",
      },
      {
        en: "You earn only while the app runs.",
        es: "Solo ganas mientras la aplicación está en marcha.",
        url: "https://packetstream.io/faq/",
      },
      {
        en: "Only one device can share from each public IP address.",
        es: "Solo un dispositivo puede compartir desde cada dirección IP pública.",
        url: "https://packetstream.io/share-bandwidth/",
      },
    ],
    example: {
      en: "100 GB routed would be $10.00 at $0.10 per GB, and $9.70 after the 3% cashout fee, before any PayPal fee. This is arithmetic on the published rate, not a forecast.",
      es: "100 GB enrutados serían 10,00 $ a 0,10 $ por GB, y 9,70 $ tras la comisión de retiro del 3 %, antes de cualquier comisión de PayPal. Es un cálculo con la tarifa publicada, no una previsión.",
    },
  },

  traffmonetizer: {
    readOn: "2026-12-09",
    publishesRate: false,
    answer: {
      en: "Traffmonetizer publishes no rate per GB on its public site. Its terms say the pricing shows in your dashboard and can change at any time.",
      es: "Traffmonetizer no publica ninguna tarifa por GB en su web pública. Sus condiciones dicen que el precio aparece en tu panel y puede cambiar en cualquier momento.",
    },
    terms: [
      {
        en: "Earnings show in US dollars in the dashboard. Traffmonetizer can set temporary limits on the sharing rate.",
        es: "Las ganancias aparecen en dólares en el panel. Traffmonetizer puede poner límites temporales a la tarifa de uso compartido.",
        url: "https://traffmonetizer.io/terms-of-service",
      },
      {
        en: "The minimum payout is $10, requested from the dashboard.",
        es: "El pago mínimo es de 10 $ y se pide desde el panel.",
        url: "https://traffmonetizer.io/terms-of-service",
      },
      {
        en: "The site lists two payout methods: USDT on Tron (TRC20), and a wire transfer for $1,000 or more.",
        es: "La web indica dos métodos de pago: USDT en Tron (TRC20) y una transferencia bancaria a partir de 1.000 $.",
        url: "https://traffmonetizer.io/",
      },
      {
        en: "The home page says payouts take 3 to 5 business days.",
        es: "La página de inicio dice que los pagos tardan de 3 a 5 días hábiles.",
        url: "https://traffmonetizer.io/",
      },
      {
        en: "The affiliate page says payment comes within 48 hours of a request.",
        es: "La página de afiliados dice que el pago llega en 48 horas desde la solicitud.",
        url: "https://traffmonetizer.io/for-affiliates/",
      },
      {
        en: "There is no sign-up bonus for a referred user: the $5 bonus ended on 1 March 2024.",
        es: "No hay bono de registro para quien llega por referido: el bono de 5 $ terminó el 1 de marzo de 2024.",
        url: "https://traffmonetizer.io/terms-of-service",
      },
    ],
    factors: [
      {
        en: "Location: devices in places with more demand earn more.",
        es: "La ubicación: los dispositivos en lugares con más demanda ganan más.",
        url: "https://traffmonetizer.io/",
      },
      {
        en: "Uptime: a device that stays online sells more traffic.",
        es: "La disponibilidad: un dispositivo que sigue conectado vende más tráfico.",
        url: "https://traffmonetizer.io/",
      },
      {
        en: "Devices on the same public IP split that IP's traffic between them.",
        es: "Los dispositivos con la misma IP pública se reparten el tráfico de esa IP.",
        url: "https://traffmonetizer.io/terms-of-service",
      },
      {
        en: "Only a residential IP is allowed. Servers, VPNs and proxies are forbidden.",
        es: "Solo se permite una IP residencial. Se prohíben los servidores, las VPN y los proxies.",
        url: "https://traffmonetizer.io/terms-of-service",
      },
    ],
  },

  repocket: {
    readOn: "2026-12-09",
    publishesRate: false,
    answer: {
      en: "Repocket publishes no rate. Its payment policy says it counts earnings mainly per GB of qualifying traffic, and that it can change the formula and the rates.",
      es: "Repocket no publica ninguna tarifa. Su política de pagos dice que calcula las ganancias sobre todo por GB de tráfico válido, y que puede cambiar la fórmula y las tarifas.",
    },
    terms: [
      {
        en: "The balance in the dashboard is not final: Repocket can adjust it, and showing it gives no right to payment.",
        es: "El saldo del panel no es definitivo: Repocket puede ajustarlo, y mostrarlo no da derecho a cobrarlo.",
        url: "https://repocket.com/payment-and-rewards-policy",
      },
      {
        en: "The minimum payout depends on the payout method and shows inside the app. The public pages give no amount.",
        es: "El pago mínimo depende del método de pago y aparece dentro de la aplicación. Las páginas públicas no dan ninguna cifra.",
        url: "https://repocket.com/payment-and-rewards-policy",
      },
      {
        en: "Unless Repocket says otherwise, you pay the payout fees, and it can take them out of the payout.",
        es: "Salvo que Repocket diga otra cosa, tú pagas las comisiones del pago, y puede descontarlas del pago.",
        url: "https://repocket.com/payment-and-rewards-policy",
      },
      {
        en: "Payouts are made on request after a review. The policy gives no processing time.",
        es: "Los pagos se hacen bajo petición tras una revisión. La política no indica un plazo.",
        url: "https://repocket.com/payment-and-rewards-policy",
      },
      {
        en: "After 12 months with no qualifying activity, Repocket may take back the unpaid balance.",
        es: "Tras 12 meses sin actividad válida, Repocket puede quedarse con el saldo no pagado.",
        url: "https://repocket.com/payment-and-rewards-policy",
      },
    ],
    factors: [
      {
        en: "Demand, region, IP or network quality, partner needs, validation and fraud checks.",
        es: "La demanda, la región, la calidad de la IP o de la red, lo que necesitan sus socios, la validación y los controles contra el fraude.",
        url: "https://repocket.com/payment-and-rewards-policy",
      },
      {
        en: "Having the app on and sharing guarantees no traffic and no earnings.",
        es: "Tener la aplicación encendida y compartiendo no garantiza tráfico ni ganancias.",
        url: "https://repocket.com/payment-and-rewards-policy",
      },
      {
        en: "Repocket may limit devices, IPs or connections per account. It states no number.",
        es: "Repocket puede limitar los dispositivos, IP o conexiones por cuenta. No indica ningún número.",
        url: "https://repocket.com/terms-and-conditions",
      },
    ],
  },
};
