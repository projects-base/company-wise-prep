/**
 * The "Fix the codebase" missions: SOLID, the design patterns and when not to use one. Each starts with a pain the
 * company feels, asks you to find the line that causes it, then to choose the repair, and names the idea at the end.
 */

export interface Choice {
  text: string
  why: string
  correct?: boolean
}

export interface Refactor {
  id: string
  stage: number
  /** Revealed at the end. */
  name: string
  group: 'SOLID' | 'Creational' | 'Structural' | 'Behavioural' | 'Judgement'
  title: string
  pain: string
  ask: string
  code: string[]
  /** Any of these line indexes (from 0) counts as finding the problem. */
  smell: number[]
  smellWhy: string
  fixes: Choice[]
  after: string[]
  takeaway: string
  lesson: string
}

export const REFACTORS: Refactor[] = [
  {
    id: 'encapsulation', stage: 1, group: 'SOLID', name: 'Encapsulation', title: 'The balance that went negative',
    pain: 'A customer has a gift balance of -40. Nobody knows which code did it.',
    ask: 'Tap the line that lets any code break the balance.',
    code: ['class GiftCard {', '    final String code;', '    public int balance;', '', '    GiftCard(String code, int balance) {', '        this.code = code;', '        this.balance = balance;', '    }', '}'],
    smell: [2], smellWhy: 'A public field can be changed from anywhere, so no single place can protect the rule "never below zero".',
    fixes: [
      { text: 'Make the field private and add spend(amount), which checks the rule', correct: true, why: 'The object now guards its own rule. Every change goes through one method.' },
      { text: 'Make it private and add getBalance() and setBalance()', why: 'A plain setter is a public field with extra typing. Any caller can still set -40.' },
      { text: 'Add a comment: "do not go below zero"', why: 'Comments do not run. The next caller will miss it.' },
    ],
    after: ['class GiftCard {', '    private int balance;', '', '    void spend(int amount) {', '        if (amount <= 0 || amount > balance)', '            throw new IllegalArgumentException("Cannot spend " + amount);', '        balance -= amount;', '    }', '}'],
    takeaway: 'Keep data and the rules about it in the same class, and offer actions, not setters.', lesson: 'J4',
  },
  {
    id: 'srp', stage: 2, group: 'SOLID', name: 'Single Responsibility Principle', title: 'The email change that broke billing',
    pain: 'Marketing changed the email wording. Now invoices show the wrong total.',
    ask: 'Tap a line that does not belong in a class about invoices.',
    code: ['class InvoiceService {', '    int total(Order order) {', '        return order.lines().stream().mapToInt(Line::cents).sum();', '    }', '', '    void emailCustomer(Order order) {', '        String body = "Hi! You owe " + total(order);', '        smtp.send(order.email(), body);', '    }', '}'],
    smell: [5, 6, 7], smellWhy: 'Finance changes the total. Marketing changes the email. One class has two reasons to change.',
    fixes: [
      { text: 'Move the email into its own InvoiceMailer class', correct: true, why: 'Each class now changes for one group of people, so an email edit cannot touch the total.' },
      { text: 'Put every method in its own class', why: 'The principle is about reasons to change, not method count. This scatters code that belongs together.' },
      { text: 'Add more tests to InvoiceService', why: 'Tests would catch this bug sooner, but the two jobs would still be tangled.' },
    ],
    after: ['class InvoiceCalculator {', '    int total(Order order) { /* only the maths */ }', '}', '', 'class InvoiceMailer {', '    private final InvoiceCalculator calculator;', '    void send(Order order) { /* only the email */ }', '}'],
    takeaway: 'Ask "who would ask for this change?" Two answers mean two classes.', lesson: 'E1',
  },
  {
    id: 'ocp', stage: 2, group: 'SOLID', name: 'Open/Closed Principle', title: 'Every new discount breaks an old one',
    pain: 'You add a PLATINUM discount, and the GOLD one stops working. Again.',
    ask: 'Tap where every new customer type forces an edit.',
    code: ['double priceFor(String type, double amount) {', '    if (type.equals("GOLD"))   return amount * 0.90;', '    if (type.equals("SILVER")) return amount * 0.95;', '    if (type.equals("STAFF"))  return amount * 0.70;', '    return amount;', '}'],
    smell: [1, 2, 3], smellWhy: 'Each new type edits a method that already works. One slip breaks the others.',
    fixes: [
      { text: 'Give each discount its own class behind a DiscountPolicy interface', correct: true, why: 'A new discount is a new class. The tested ones are never opened.' },
      { text: 'Replace the ifs with a switch', why: 'It reads better, but you still edit the same method for every new type.' },
      { text: 'Copy the method for each new type', why: 'Now a shared rule, such as rounding, has to be fixed in many places.' },
    ],
    after: ['interface DiscountPolicy { double apply(double amount); }', '', 'record GoldDiscount() implements DiscountPolicy {', '    public double apply(double amount) { return amount * 0.90; }', '}', '// PLATINUM? Add a class. Nothing above changes.'],
    takeaway: 'Put the part that keeps changing behind an interface. Add code instead of editing it.', lesson: 'E1',
  },
  {
    id: 'lsp', stage: 2, group: 'SOLID', name: 'Liskov Substitution Principle', title: 'The refund that crashed the night job',
    pain: 'The nightly refund job stopped halfway. It had reached a gift card.',
    ask: 'Tap the line that breaks the promise of the parent class.',
    code: ['class PaymentMethod {', '    void pay(int cents) { /* ... */ }', '    void refund(int cents) { /* ... */ }', '}', '', 'class GiftCardPayment extends PaymentMethod {', '    @Override void refund(int cents) {', '        throw new UnsupportedOperationException();', '    }', '}'],
    smell: [6, 7], smellWhy: "Code that works with any PaymentMethod now fails for one kind. The subclass does not keep the parent's promise.",
    fixes: [
      { text: 'Move refund() to a Refundable interface that only refundable methods implement', correct: true, why: 'The refund job asks for Refundable, so a gift card cannot even be passed in. The compiler guards it.' },
      { text: "Make the gift card's refund() do nothing", why: 'Worse: the job reports success and the customer never gets the money.' },
      { text: 'Check instanceof GiftCardPayment in the refund job', why: 'Every caller would need the same check, for every future exception to the rule.' },
    ],
    after: ['interface PaymentMethod { void pay(int cents); }', 'interface Refundable    { void refund(int cents); }', '', 'class CardPayment implements PaymentMethod, Refundable { }', 'class GiftCardPayment implements PaymentMethod { }'],
    takeaway: 'A subtype must work everywhere its parent does. "Not supported" is the warning sign.', lesson: 'E1',
  },
  {
    id: 'isp', stage: 2, group: 'SOLID', name: 'Interface Segregation Principle', title: 'Four empty methods',
    pain: 'A new "export only" tool had to implement five methods but uses one. The rest are empty, and someone just called one.',
    ask: 'Tap a line that forces the exporter to promise too much.',
    code: ['interface ReportTool {', '    byte[] exportPdf(Report r);', '    void print(Report r);', '    void email(Report r);', '    void archive(Report r);', '    void schedule(Report r);', '}', '', 'class PdfExporter implements ReportTool { /* 4 empty methods */ }'],
    smell: [0, 2, 3, 4, 5, 8], smellWhy: 'One wide interface makes every class implement everything, even what it cannot do.',
    fixes: [
      { text: 'Split it into small interfaces, such as Exporter, Printer and Mailer', correct: true, why: 'A class promises only what it does, and callers ask only for what they need.' },
      { text: 'Add default empty methods to the interface', why: 'The empty methods are still there and still callable. You only hid them.' },
      { text: 'Make it an abstract class', why: 'Same wide promise, and now classes can extend only one parent.' },
    ],
    after: ['interface Exporter { byte[] exportPdf(Report r); }', 'interface Mailer   { void email(Report r); }', '', 'class PdfExporter implements Exporter { }', 'class FullSuite   implements Exporter, Mailer { }'],
    takeaway: 'Shape interfaces around what callers need, not around everything a class can do.', lesson: 'E1',
  },
  {
    id: 'dip', stage: 2, group: 'SOLID', name: 'Dependency Inversion Principle', title: 'Tests that send real text messages',
    pain: 'Every test run sends real text messages, and the bill is growing.',
    ask: 'Tap the line that ties the service to one provider.',
    code: ['class OrderService {', '    private final TextClient sms = new TextClient(API_KEY);', '', '    void place(Order order) {', '        save(order);', '        sms.send(order.phone(), "Order received");', '    }', '}'],
    smell: [1], smellWhy: 'The service builds its own provider, so nobody can swap it, not even a test.',
    fixes: [
      { text: 'Depend on a Notifier interface and receive it in the constructor', correct: true, why: 'The business code owns the interface. Production passes the real one and tests pass a fake.' },
      { text: 'Add if (isTest) return; before sending', why: 'Test logic now lives in production code, and the real path is never tested.' },
      { text: 'Make TextClient a static singleton', why: 'It is even harder to replace. Now the whole app is tied to it.' },
    ],
    after: ['interface Notifier { void send(String to, String text); }', '', 'class OrderService {', '    private final Notifier notifier;', '    OrderService(Notifier notifier) { this.notifier = notifier; }', '}', '// Spring injects the real one. A test passes a fake.'],
    takeaway: 'Business code depends on interfaces it owns, and details plug in from outside. Injection is how you deliver them.', lesson: 'E1',
  },
  {
    id: 'factory', stage: 3, group: 'Creational', name: 'Factory', title: 'The same choice in eleven files',
    pain: 'Choosing a shipping company takes the same if chain in eleven files. Three of them are out of date.',
    ask: 'Tap where the choice of class is made by the wrong code.',
    code: ['void checkout(Order order) {', '    Carrier carrier;', '    if (order.weightKg() > 30) carrier = new FreightCarrier();', '    else if (order.express())  carrier = new AirCarrier();', '    else                       carrier = new PostCarrier();', '    carrier.ship(order);', '}'],
    smell: [2, 3, 4], smellWhy: 'Checkout should use a carrier, not know how to pick and build one.',
    fixes: [
      { text: 'Move the choice into one CarrierFactory.forOrder(order)', correct: true, why: 'The rule lives in one place. All eleven callers just ask.' },
      { text: 'Use a Builder for the carrier', why: 'A Builder helps when one object has many optional parts. Here the question is which class to make.' },
      { text: 'Make each carrier a singleton', why: 'That changes how many exist. The if chain is still copied eleven times.' },
    ],
    after: ['class CarrierFactory {', '    Carrier forOrder(Order order) {', '        if (order.weightKg() > 30) return new FreightCarrier();', '        if (order.express())       return new AirCarrier();', '        return new PostCarrier();', '    }', '}'],
    takeaway: 'When several callers decide which class to create, put that decision in one place.', lesson: 'E2',
  },
  {
    id: 'builder', stage: 3, group: 'Creational', name: 'Builder', title: 'true, false, null, true',
    pain: 'Customers got a night delivery they did not ask for. Two arguments were swapped.',
    ask: 'Tap a line nobody can review safely.',
    code: ['class Delivery {', '    Delivery(String address, boolean night, boolean gift,', '             String note, boolean signature) { /* ... */ }', '}', '', 'var d = new Delivery(address, true, false, null, true);'],
    smell: [1, 2, 5], smellWhy: 'The compiler cannot tell one boolean from the next, and neither can a reviewer.',
    fixes: [
      { text: 'Add a Builder with named steps and a check in build()', correct: true, why: 'Each value is named where it is set, optional ones can be left out, and build() rejects bad mixes.' },
      { text: 'Add more constructors for common cases', why: 'The number of mixes explodes, and the booleans are still unnamed.' },
      { text: 'Use an empty constructor and setters', why: 'The names are clear, but a half-built object can now escape, and it can change later.' },
    ],
    after: ['var d = Delivery.to(address)', '        .gift()', '        .signatureRequired()', '        .build();   // checks the rules once'],
    takeaway: 'Many optional values? Name each one, then validate once at the end.', lesson: 'E2',
  },
  {
    id: 'singleton', stage: 3, group: 'Creational', name: 'Singleton', title: 'Two connection pools',
    pain: 'Under load, the database reports twice the connections you configured.',
    ask: 'Tap a line where two threads can both win.',
    code: ['class Pool {', '    private static Pool instance;', '', '    static Pool get() {', '        if (instance == null) {', '            instance = new Pool();', '        }', '        return instance;', '    }', '}'],
    smell: [4, 5], smellWhy: 'Two threads can both see null before either assigns, so each builds a pool.',
    fixes: [
      { text: 'Let the container create one instance and inject it', correct: true, why: 'Spring beans are singletons by default. You get one pool, safe creation, and tests can replace it.' },
      { text: 'Add volatile to the field and change nothing else', why: 'Threads now see fresh values, but two can still pass the null check together.' },
      { text: 'Create a pool in each class that needs one', why: 'That is the same bug, on purpose.' },
    ],
    after: ['@Bean', 'Pool pool() { return new Pool(); }   // one per application', '', '// Without a container, an enum is the safest form:', 'enum PoolHolder { INSTANCE; final Pool pool = new Pool(); }'],
    takeaway: 'You usually want one instance, not global access. Let the container manage it.', lesson: 'E2',
  },
  {
    id: 'adapter', stage: 3, group: 'Structural', name: 'Adapter', title: 'A new payment company, forty edits',
    pain: "You are changing payment company, and the old one's method names are in forty files.",
    ask: "Tap a line where someone else's API leaks into your code.",
    code: ['class CheckoutService {', '    private final OldPayGateway gateway;', '', '    void pay(Order order) {', '        var request = new OldPayRequest();', '        request.setAmtInMinorUnits(order.cents());', '        gateway.executeTxn(request);', '    }', '}'],
    smell: [1, 4, 5, 6], smellWhy: "Checkout speaks the provider's language, so changing provider changes checkout.",
    fixes: [
      { text: 'Define your own PaymentPort and wrap each provider in an adapter', correct: true, why: 'Your code speaks your terms. A new provider is one new adapter.' },
      { text: 'Rename the calls with find and replace', why: 'It works today, and you do it all again next time.' },
      { text: 'Extend OldPayGateway and override executeTxn', why: "You are now tied to the old provider's class as well as its method." },
    ],
    after: ['interface PaymentPort { void charge(int cents); }', '', 'class NewPayAdapter implements PaymentPort {', '    private final NewPayClient client;', '    NewPayAdapter(NewPayClient client) { this.client = client; }', '    public void charge(int cents) {', '        client.createPayment(new Amount(cents));', '    }', '}'],
    takeaway: 'Wrap outside code in your own interface, so its changes stop at the edge.', lesson: 'E3',
  },
  {
    id: 'decorator', stage: 3, group: 'Structural', name: 'Decorator', title: 'LoggingCachingRetryingClient',
    pain: 'You have a logging client, a caching client and a logging-and-caching client. Now someone wants retries too.',
    ask: 'Tap a line that shows the number of classes is exploding.',
    code: ['class PriceClient { int price(String sku) { /* ... */ } }', '', 'class LoggingClient extends PriceClient { }', 'class CachingClient extends PriceClient { }', 'class LoggingCachingClient extends CachingClient { }', '// next: RetryingLoggingCachingClient?'],
    smell: [4, 5], smellWhy: 'Inheritance needs one class for every mix. Three extras already allow seven mixes.',
    fixes: [
      { text: 'Make each extra a wrapper that has the same interface and holds another client', correct: true, why: 'Three small wrappers give every mix, in any order, chosen when you build the object.' },
      { text: 'Put all three into PriceClient with on and off flags', why: 'One class now has every job and every flag mix to test.' },
      { text: 'Use an abstract base class with hooks', why: 'You would still need one subclass for every mix.' },
    ],
    after: ['interface PriceSource { int price(String sku); }', '', 'record Logging(PriceSource next) implements PriceSource { /* ... */ }', 'record Retrying(PriceSource next) implements PriceSource { /* ... */ }', '', 'var source = new Logging(new Retrying(new HttpPrices()));'],
    takeaway: "Add behaviour by wrapping, not by subclassing. Java's own streams work this way.", lesson: 'E3',
  },
  {
    id: 'proxy', stage: 3, group: 'Structural', name: 'Proxy', title: 'The transaction that never started',
    pain: 'An order failed halfway, but half of it was saved. The method says @Transactional.',
    ask: 'Tap the call that skips the transaction.',
    code: ['@Service', 'class OrderService {', '    public void importAll(List<Order> orders) {', '        for (Order o : orders) this.saveOrder(o);', '    }', '', '    @Transactional', '    public void saveOrder(Order o) { /* two inserts */ }', '}'],
    smell: [3], smellWhy: 'Spring starts the transaction in a proxy that wraps your object. A call through "this" never passes through it.',
    fixes: [
      { text: 'Move saveOrder into another bean and call it from here', correct: true, why: "The call now goes through that bean's proxy, so each order gets its own transaction." },
      { text: 'Make saveOrder private', why: 'The proxy cannot intercept a private method at all.' },
      { text: 'Put @Transactional on importAll instead', why: 'Now the whole import is one transaction, so a single bad order rolls back all of them.' },
    ],
    after: ['@Service', 'class OrderImporter {', '    private final OrderWriter writer;   // Spring injects the proxy', '    OrderImporter(OrderWriter writer) { this.writer = writer; }', '    public void importAll(List<Order> orders) {', '        orders.forEach(writer::saveOrder);', '    }', '}'],
    takeaway: 'A proxy stands in front of an object and adds control. It only works if calls go through it.', lesson: 'E3',
  },
  {
    id: 'facade', stage: 3, group: 'Structural', name: 'Facade', title: 'Seven steps to place one order',
    pain: 'The web and mobile teams each place orders in a slightly different way. Mobile forgets to reserve stock.',
    ask: 'Tap a step that a caller could easily forget.',
    code: ['// in the web controller', 'var customer = customers.find(id);', 'fraud.check(customer);', 'stock.reserve(items);', 'var price = pricing.quote(items);', 'payments.charge(customer, price);', 'orders.save(customer, items, price);', 'mailer.confirm(customer);'],
    smell: [2, 3, 4, 5, 6, 7], smellWhy: 'Every caller must know all the steps and their order. Miss one and nothing complains.',
    fixes: [
      { text: 'Offer one OrderFacade.place(id, items) that runs the steps', correct: true, why: 'Callers have one simple door, and the steps live in one place.' },
      { text: 'Write the steps in a wiki page', why: 'It helps new people, but code will still drift from it.' },
      { text: 'Merge all those services into one class', why: 'You would fix the callers and create a class with seven reasons to change.' },
    ],
    after: ['class OrderFacade {', '    OrderId place(CustomerId id, List<Item> items) {', '        // find, check, reserve, quote, charge, save, confirm', '    }', '}', '', 'orderFacade.place(id, items);   // web and mobile'],
    takeaway: 'Give a complicated group of classes one simple entrance.', lesson: 'E3',
  },
  {
    id: 'strategy', stage: 3, group: 'Behavioural', name: 'Strategy', title: 'Sort by whatever marketing wants',
    pain: 'Marketing wants search results ranked differently in each country, and to switch between rankings at any time.',
    ask: 'Tap where the way of ranking is fixed inside the search.',
    code: ['class Search {', '    List<Product> find(String text, String rankBy) {', '        var found = index.lookup(text);', '        if (rankBy.equals("PRICE")) found.sort(byPrice);', '        else if (rankBy.equals("SALES")) found.sort(bySales);', '        return found;', '    }', '}'],
    smell: [3, 4], smellWhy: 'Finding and ranking are mixed. Each new way to rank edits the search.',
    fixes: [
      { text: 'Pass in a Ranking object that the search uses without knowing which one it is', correct: true, why: 'The algorithm is now a part you can swap while running, by country or by test group.' },
      { text: 'Make PriceSearch and SalesSearch subclasses', why: 'The choice is fixed when the object is built, so you cannot switch the ranking of an existing search.' },
      { text: 'Move the ifs to a private method', why: 'It is tidier, but every new ranking still edits this class.' },
    ],
    after: ['interface Ranking extends Comparator<Product> { }', '', 'List<Product> find(String text, Ranking ranking) {', '    var found = index.lookup(text);', '    found.sort(ranking);', '    return found;', '}'],
    takeaway: 'Same job, several ways to do it, chosen at runtime. In Java a lambda is often enough.', lesson: 'E4',
  },
  {
    id: 'observer', stage: 3, group: 'Behavioural', name: 'Observer', title: 'Slow loyalty points stop orders',
    pain: 'The loyalty points service is slow today, so nobody can place an order.',
    ask: 'Tap a line that checkout should not have to know about.',
    code: ['void place(Order order) {', '    orders.save(order);', '    mailer.sendReceipt(order);', '    loyalty.addPoints(order);', '    analytics.track(order);', '}'],
    smell: [2, 3, 4], smellWhy: 'Placing an order directly calls everyone who is interested, waits for each, and fails with them.',
    fixes: [
      { text: 'Publish an OrderPlaced event and let the others listen for it', correct: true, why: 'Checkout announces a fact, and new listeners join without editing it. Run them after the commit, in the background.' },
      { text: 'Wrap each call in try and catch', why: 'Failures stop spreading, but slow calls still hold up the customer.' },
      { text: 'Call loyalty before saving the order', why: 'Now a slow loyalty service stops the order from being saved at all.' },
    ],
    after: ['@Transactional', 'void place(Order order) {', '    orders.save(order);', '    events.publishEvent(new OrderPlaced(order.id()));', '}', '', '@Async @TransactionalEventListener', 'void addPoints(OrderPlaced event) { /* ... */ }'],
    takeaway: "Announce what happened and let others react. A plain Spring listener still runs in the caller's thread, so make slow ones async.", lesson: 'E4',
  },
  {
    id: 'template', stage: 3, group: 'Behavioural', name: 'Template Method', title: 'Two imports, one forgotten check',
    pain: 'The CSV import removes duplicates. The JSON import started as a copy, and it does not.',
    ask: 'Tap a line where the same flow was written again.',
    code: ['class CsvImport {', '    void run(Path file) { open(file); parseCsv(); removeDuplicates(); save(); }', '}', '', 'class JsonImport {', '    void run(Path file) { open(file); parseJson(); save(); }', '}'],
    smell: [1, 5], smellWhy: 'The same steps are written twice, so a fix in one never reaches the other.',
    fixes: [
      { text: 'Write the steps once in a base class and leave only parse() to the subclasses', correct: true, why: 'The order of steps is fixed in one final method. Subclasses fill in the one part that differs.' },
      { text: 'Add removeDuplicates() to JsonImport', why: "That fixes today's bug. The next step will be forgotten in the same way." },
      { text: 'Make JsonImport extend CsvImport', why: 'A JSON import is not a CSV import. It would inherit CSV details it must then undo.' },
    ],
    after: ['abstract class FileImport {', '    final void run(Path file) {', '        open(file); parse(); removeDuplicates(); save();', '    }', '    protected abstract void parse();', '}'],
    takeaway: 'Fixed order of steps, one step varies. If several parts vary, prefer Strategy.', lesson: 'E4',
  },
  {
    id: 'chain', stage: 4, group: 'Behavioural', name: 'Chain of Responsibility', title: 'The 400-line request check',
    pain: 'Login, limits and validation all sit in one method. Admin pages need the same checks in a different order.',
    ask: 'Tap where separate checks are glued together.',
    code: ['Response handle(Request req) {', '    if (!tokens.valid(req)) return unauthorized();', '    if (!limits.allow(req)) return tooMany();', '    if (!schema.ok(req))    return badRequest();', '    return controller.call(req);', '}'],
    smell: [1, 2, 3], smellWhy: 'Each check is its own idea, but you cannot reuse, reorder or remove one without editing all.',
    fixes: [
      { text: 'Make each check a Filter that either answers or passes the request on', correct: true, why: 'Filters are small and tested alone, and each route lists the ones it wants, in order.' },
      { text: 'Copy the method for admin pages', why: 'Two copies of your security checks will drift apart.' },
      { text: 'Turn the checks into boolean flags on the method', why: 'handle(req, true, false, true) still holds every check, and nobody can read the call.' },
    ],
    after: ['interface Filter { Response handle(Request req, Chain next); }', '', 'class RateLimitFilter implements Filter {', '    public Response handle(Request req, Chain next) {', '        return limits.allow(req) ? next.proceed(req) : tooMany();', '    }', '}'],
    takeaway: 'A line of handlers, where each one answers or passes it on. Servlet filters and Spring Security work this way.', lesson: 'E4',
  },
  {
    id: 'state', stage: 4, group: 'Behavioural', name: 'State', title: 'The cancelled order that shipped',
    pain: 'A cancelled order was delivered. Each method checks the status for itself, and one check is missing.',
    ask: 'Tap the method that forgot its check.',
    code: ['class Order {', '    String status = "NEW";', '    void pay()    { if (status.equals("NEW"))  status = "PAID"; }', '    void ship()   { status = "SHIPPED"; }', '    void cancel() { if (!status.equals("SHIPPED")) status = "CANCELLED"; }', '}'],
    smell: [3], smellWhy: 'ship() never looks at the status. The rules are spread over every method, so gaps are easy to miss.',
    fixes: [
      { text: 'Make the state itself decide which moves are allowed, and ask it before every change', correct: true, why: 'All the rules sit in one place. A cancelled order allows no moves, so it can never ship.' },
      { text: 'Use an enum for the status and change nothing else', why: 'Typos become impossible, which is good, but ship() still ships anything.' },
      { text: 'Add boolean isCancelled and isShipped', why: 'Now impossible mixes exist, such as both true at once.' },
    ],
    after: ['enum Status {', '    NEW, PAID, SHIPPED, CANCELLED;', '    boolean canMoveTo(Status next) {', '        return switch (this) {', '            case NEW  -> next == PAID || next == CANCELLED;', '            case PAID -> next == SHIPPED || next == CANCELLED;', '            case SHIPPED, CANCELLED -> false;', '        };', '    }', '}', '// The full pattern: one class per state, when each state also behaves differently.'],
    takeaway: 'When what you can do depends on where you are, put the allowed moves in one place.', lesson: 'E4',
  },
  {
    id: 'command', stage: 4, group: 'Behavioural', name: 'Command', title: 'Undo, please',
    pain: 'Support changed 300 prices by mistake. They want an undo button and a history.',
    ask: 'Tap the line that forgets what it replaced.',
    code: ['class PriceAdmin {', '    void setPrice(Product product, int cents) {', '        product.setPrice(cents);', '    }', '}'],
    smell: [2], smellWhy: 'The action happens and is gone. Nothing records the old price, or that a change happened.',
    fixes: [
      { text: 'Turn each change into an object that can run and undo itself, and keep a list', correct: true, why: 'The list is your history, and undo reverses the last one. You can also queue or repeat them.' },
      { text: 'Copy the whole catalogue before every change', why: 'It works for a tiny shop. With a million products, every click copies everything.' },
      { text: 'Log the new price to a file', why: 'You can see what happened, but the old value is still lost.' },
    ],
    after: ['class SetPrice implements Change {', '    private final Product product; private final int cents;', '    private int before;', '    SetPrice(Product product, int cents) { this.product = product; this.cents = cents; }', '    public void run()  { before = product.price(); product.setPrice(cents); }', '    public void undo() { product.setPrice(before); }', '}', '', 'change.run(); history.push(change);'],
    takeaway: 'Make an action an object, and you can store, queue, repeat and undo it.', lesson: 'E4',
  },
  {
    id: 'over-engineering', stage: 4, group: 'Judgement', name: 'Keep it simple', title: 'One tax rate, five types',
    pain: 'Changing one tax rate took two days, because nobody could find where it was.',
    ask: 'Tap something that makes this harder without earning its place.',
    code: ['interface TaxStrategy { int tax(int cents); }', 'class DefaultTaxStrategy implements TaxStrategy { /* 18% */ }', 'abstract class AbstractTaxStrategyFactory { }', 'class DefaultTaxStrategyFactory extends AbstractTaxStrategyFactory { }', 'class TaxStrategyProvider { /* returns the only factory */ }', '// There is one country and one rate.'],
    smell: [0, 1, 2, 3, 4], smellWhy: 'There is only one rule. Every extra type is a guess about a future that may never come.',
    fixes: [
      { text: 'Replace it all with one small method', correct: true, why: 'One rule, one place. If a second country arrives, adding the interface then takes minutes.' },
      { text: 'Add a TaxStrategyRegistry so the factory is easier to find', why: 'You would be adding a sixth type to explain the other five.' },
      { text: 'Keep it, because it follows the Open/Closed Principle', why: 'That principle protects against changes you expect. Here nothing varies.' },
    ],
    after: ['static int tax(int cents) {', '    return Math.round(cents * 18 / 100f);', '}'],
    takeaway: 'A pattern must pay for itself. Wait for the second real case, and say so in interviews.', lesson: 'R2',
  },
  {
    id: 'shared-database', stage: 5, group: 'Judgement', name: 'Service boundaries', title: 'Microservices that release together',
    pain: 'You split the shop into services to move faster. Now every release needs four teams on one call.',
    ask: 'Tap a line that keeps the services tied together.',
    code: ['services:', '  orders:    { database: shop_db, port: 8081 }', '  stock:     { database: shop_db, port: 8082 }', '  customers: { database: shop_db, port: 8083 }', '# orders runs: SELECT ... FROM stock JOIN customers ...'],
    smell: [1, 2, 3, 4], smellWhy: 'They share one database, so a column change in one breaks the others. This is a distributed monolith.',
    fixes: [
      { text: 'Give each service its own data, and let others use its API or events', correct: true, why: 'A team can change its tables freely. The price is that copies in other services may be slightly behind.' },
      { text: 'Split into smaller services', why: 'More pieces sharing the same tables means more teams on the call.' },
      { text: 'Share one library with all the table classes', why: 'Now they must also upgrade that library together.' },
    ],
    after: ['services:', '  orders:    { database: orders_db }', '  stock:     { database: stock_db, publishes: [StockChanged] }', '  customers: { database: customers_db }', '# One small team? A modular monolith gives the same boundaries with one release.'],
    takeaway: 'Services are independent only when their data is. If you cannot split the data, do not split the service.', lesson: 'S10',
  },
]
