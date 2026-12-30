---
title: Java 25, 26 or 27? Choosing the right Java version
date: 2026-12-29
topic: devops
emoji: ☕
summary: A simple guide to Java versions, new features and safe upgrades.
intro: I want to try new Java features without breaking the app.
status: Published
read_minutes: 6
order: 0
layout: cards
---

## 01 · Which version should I use?

| Type | Meaning | Use it for |
| --- | --- | --- |
| **LTS** (Long-Term Support) | A release with a longer security and bug-fix support window. | Production and long-lived services. Upgrade less frequently while keeping security patches current. |
| **GA** (General Availability) | Official, stable release. Can be LTS or non-LTS. | Production when your framework, libraries and JDK provider support it. Non-LTS needs a faster upgrade schedule. |
| **EA** (Early Access) | Pre-release build of a future Java version. | Local experiments and compatibility testing. Avoid production. |
| **Preview feature** | An optional feature that can change before becoming permanent. | Try new APIs in a sandbox. Requires `--enable-preview`; avoid depending on it in production. |

| Version | Type | When to upgrade |
| --- | --- | --- |
| **Java 25** | LTS | Apply security patches regularly. Evaluate Java 29 LTS when released and your dependencies are ready. |
| **Java 26** | Non-LTS | Oracle's regular update window ended Sep 2026. Move to 27 or a supported LTS if still using it. |
| **Java 27** | Latest stable (non-LTS) | Plan an upgrade before Oracle's regular updates end in Mar 2027. Check the next release in staging first. |
| **Java 28** | EA | Try the early build locally; wait for GA (planned Mar 2027) and verify library support before production. |

[Java support roadmap](https://www.oracle.com/java/technologies/java-se-support-roadmap.html) (as at 29 Dec 2026). Support dates vary by JDK provider.

## 02 · What's new? Java 25 vs 26 vs 27

**Same** means the code or behaviour stays the same. Preview features are experimental, not recommended for production. Examples focus on the changed lines; imports and surrounding class/method code are omitted where appropriate.

| Feature | Java 25 | Java 26 | Java 27 |
| --- | --- | --- | --- |
| Shorter main method | **New, stable** `void main()` | Same | Same |
| Scoped values | **New, stable** `ScopedValue.where(...)` | Same | Same |
| Lazy initialization | **Preview 1** `StableValue.supplier` | **Preview 2** `LazyConstant.of` | **Preview 3** Same example |
| Structured concurrency | **Preview 5** `StructuredTaskScope.open()` | **Preview 6** Revised API | **Preview 7** Revised API; same basic example |
| HTTP client | `HTTP_2` | **New** `HTTP_3` | Same |
| G1 garbage collection | G1 is default on server-class machines | Improved throughput; same flag | **Default everywhere** |
| Compact object headers | **New, opt-in** JVM flag | Same | **Default** on supported HotSpot JVMs |
| JFR redaction | No built-in key filtering | Same | **New** `redact-key` option |
| TLS 1.3 hybrid key exchange | Traditional algorithms | Same | **New** hybrid post-quantum key exchange by default |

### 1. Shorter main method (Java 25+)

**Before: traditional Java**

```java
public class Hello {
    public static void main(String[] args) {
        System.out.println("Hi, Lulu!");
    }
}
```

**After: Java 25, 26 and 27**

```java
void main() {
    IO.println("Hi, Lulu!");
}
```

- **Difference:** no explicit class, static main or arguments needed.
- **When to use:** small scripts, learning exercises or CLI prototypes. Keep explicit classes for normal multi-file services.

### 2. Scoped values (Java 25+)

**Before: ThreadLocal**

```java
static final ThreadLocal<String> OFFICE =
    new ThreadLocal<>();

OFFICE.set("W1");
try {
    handleRequest();
} finally {
    OFFICE.remove();
}
```

**After: Java 25, 26 and 27**

```java
static final ScopedValue<String> OFFICE =
    ScopedValue.newInstance();

ScopedValue.where(OFFICE, "W1")
    .run(() -> handleRequest());
```

- **Difference:** the office ID is bound for the duration of the call; no manual cleanup. Inside `handleRequest()`, read `OFFICE.get()`.
- **When to use:** read-only request IDs or tenant context in synchronous call scopes. Not a replacement for explicitly propagating context through asynchronous Vert.x callbacks.

### 3. Lazy initialization (Java 25–27 preview)

**Before: eager initialization**

```java
final Settings settings = loadSettings();

// Already loaded, even if not needed
settings.theme();
```

**After: Java 26 and 27 preview**

```java
var settings = LazyConstant.of(
    () -> loadSettings());

settings.get().theme();
```

- **Difference:** the first `get()` loads settings; later calls reuse the result. In Java 25 preview, use `StableValue.supplier(() -> loadSettings())` instead.
- **When to use:** expensive, optional configuration or helper objects. Do not use for settings that need refreshing.
- **Preview:** enable with `--enable-preview` on the matching JDK; API may change.

### 4. Structured concurrency (Java 25–27 preview)

**Before: CompletableFuture**

```java
var birbs = CompletableFuture
    .supplyAsync(() -> loadBirbs());
var tickets = CompletableFuture
    .supplyAsync(() -> loadTickets());

return new Dashboard(
    birbs.join(), tickets.join());
```

**After: basic scope example in 25–27**

```java
try (var scope = StructuredTaskScope.open()) {
    var birbs = scope.fork(
        () -> loadBirbs());
    var tickets = scope.fork(
        () -> loadTickets());
    scope.join();
    return new Dashboard(
        birbs.get(), tickets.get());
}
```

- **Difference:** subtasks belong to one scope, with coordinated failure, cancellation and cleanup. The default scope interrupts unfinished siblings if a task fails.
- **When to use:** parallel calls for one dashboard request on virtual threads. In Vert.x event loops, do not block; use asynchronous composition instead.
- **Preview:** the simple example stays similar; custom joiners and failure APIs change. Imports, helper methods and exception declarations omitted for brevity.

### 5. HTTP/3 (Java 26+)

**Before: Java 25**

```java
var client = HttpClient.newBuilder()
    .version(HttpClient.Version.HTTP_2)
    .build();
```

**After: Java 26 and 27**

```java
var client = HttpClient.newBuilder()
    .version(HttpClient.Version.HTTP_3)
    .build();
```

- **Difference:** the JDK HTTP client can negotiate HTTP/3 over QUIC, with fallback when supported by its configuration.
- **When to use:** outbound HTTPS calls to servers supporting HTTP/3, especially unreliable networks. Does not automatically enable HTTP/3 in other libraries.

### 6. G1 garbage collector (Java 26–27)

**Before: Java 25 and 26**

```bash
# Explicitly select G1 if needed
java -XX:+UseG1GC -jar app.jar
```

**After: Java 27**

```bash
# G1 is the default everywhere
java -jar app.jar
```

- **Difference:** Java 26 reduces synchronization overhead; 27 defaults to G1 even in small environments. Explicit GC choices still work.
- **When to use:** general backend services; compare latency, throughput and memory before changing collectors.

### 7. Compact object headers (Java 25–27)

**Before: Java 25 and 26**

```bash
# Opt into smaller object headers
java -XX:+UseCompactObjectHeaders \
  -jar app.jar
```

**After: Java 27**

```bash
# Enabled by default where supported
java -jar app.jar
```

- **Difference:** smaller object metadata means less heap overhead per object. No business code change.
- **When to use:** high-object-count Java services, such as routing state held in memory. Measure heap and performance with representative traffic.

### 8. JFR redaction (Java 27)

**Before: Java 25 and 26**

```bash
java -XX:StartFlightRecording=filename=app.jfr,duration=30s \
  -jar app.jar
```

**After: Java 27**

```bash
java -XX:StartFlightRecording=filename=app.jfr,duration=30s \
  -XX:FlightRecorderOptions='redact-key=+*token*' \
  -jar app.jar
```

- **Difference:** matching environment/system-property values in supported JFR events are redacted before recording. Best effort, not all event types or log files.
- **When to use:** collect diagnostic recordings to investigate latency or memory without unnecessarily exposing secrets. Check the output before sharing.

### 9. TLS 1.3 hybrid key exchange (Java 27)

- **Before:** TLS 1.3 uses conventional key exchange.
- **After:** the standard Java TLS stack also supports hybrid quantum-resistant key exchange. No application code change is needed; the negotiated algorithm depends on the peer.
- **When to use:** keep TLS libraries current for secure service communication. Verify negotiated protocols and compatibility in staging.

**References**

- [Java 25 language changes](https://docs.oracle.com/en/java/javase/25/language/java-language-changes-release.html)
- [Java 26 changes](https://docs.oracle.com/en/java/javase/26/migrate/significant-changes-jdk-26-release.html)
- [Java 27 changes](https://docs.oracle.com/en/java/javase/27/migrate/significant-changes-jdk-27-release.html)
- [ScopedValue](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ScopedValue.html)
- [StableValue (25)](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/StableValue.html) · [LazyConstant (27)](https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/LazyConstant.html)
- [Structured concurrency](https://docs.oracle.com/en/java/javase/27/core/structured-concurrency.html)
- [JFR redaction options](https://docs.oracle.com/en/java/javase/27/docs/specs/man/java.html)

## 03 · Where is Java defined in a project?

```text
tiny-ceo/
├── .github/workflows/ci.yml
└── backend/
    ├── pom.xml             # Java & library versions
    ├── mvnw
    ├── .mvn/wrapper/       # Maven wrapper
    ├── Dockerfile          # Java runtime
    └── src/
        ├── main/java/com/tinyceo/App.java
        └── test/java/com/tinyceo/AppTest.java
```

### App.java

```java
package com.tinyceo;

public class App {
    public static void main(String[] args) {
        System.out.println("Hello, Lulu!");
    }
}
```

### pom.xml

```xml
<properties>
    <maven.compiler.release>27</maven.compiler.release>
    <vertx.version>5.2.5</vertx.version>
</properties>
```

- Compiler release: targets the Java APIs and bytecode version. Does not install Java.
- Vert.x version: used by the dependency or BOM in the POM.

## 04 · How do I upgrade?

Example: Java 25 → 27.

| Where | Before | After |
| --- | --- | --- |
| Local JDK | Java 25 | Install/select Java 27 |
| pom.xml | `maven.compiler.release = 25` | `maven.compiler.release = 27` |
| ci.yml | `java-version: '25'` | `java-version: '27'` |
| Dockerfile | `FROM eclipse-temurin:25-jre-ubi10-minimal` | `FROM eclipse-temurin:27-jre-ubi10-minimal` |

For packages, update the version in the dependency or BOM (e.g. Vert.x 5.2.4 → 5.2.5). Pin tested versions and image digests for deployment.

```bash
cd backend
java -version
./mvnw -version
./mvnw dependency:tree
./mvnw clean verify
```

### How often should I upgrade?

- Follow your company's upgrade convention and approved JDK versions.
- Apply security patches promptly; review regular updates every quarter.
- Non-LTS: plan the next release before support ends. LTS: evaluate the next LTS when ready.
- Check library, compiler plugin and container compatibility. Test and roll out gradually.

[Maven compiler guide](https://maven.apache.org/plugins/maven-compiler-plugin/examples/set-compiler-release.html) · [Temurin images](https://hub.docker.com/_/eclipse-temurin) · [Java migration guide](https://docs.oracle.com/en/java/javase/27/migrate/)

**Takeaway:** Stay supported, upgrade on purpose, and experiment separately. ☕
