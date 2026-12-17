package com.margelo.nitro.core

// Synchronous stand-ins for JNI-backed values. Tests drive each exchange explicitly.
class ArrayBuffer(val bytes: ByteArray) {
  val size get() = bytes.size
  fun toByteArray() = bytes.copyOf()
  companion object { fun copy(data: ByteArray) = ArrayBuffer(data.copyOf()) }
}

class Promise<T>(var result: Result<T>? = null) {
  fun resolve(value: T) { check(result == null); result = Result.success(value) }
  fun reject(error: Throwable) { check(result == null); result = Result.failure(error) }
  companion object {
    fun <T> resolved(value: T) = Promise(Result.success(value))
    fun <T> rejected(error: Throwable) = Promise<T>(Result.failure(error))
    fun <T> parallel(executor: Any, work: () -> T) = Promise(runCatching(work))
  }
}

class Callback<T>(val body: T)
fun <A, B> Callback<(A, B) -> Unit>.callAndForget(a: A, b: B) = body(a, b)
fun <A> Callback<(A) -> Unit>.callAndForget(a: A) = body(a)
object RuntimeResources { fun register(resource: AutoCloseable) {} }
