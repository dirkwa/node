#ifndef SRC_CAN_WRAP_H_
#define SRC_CAN_WRAP_H_

#if defined(NODE_WANT_INTERNALS) && NODE_WANT_INTERNALS

#include "async_wrap.h"
#include "connection_wrap.h"

namespace node {

class ExternalReferenceRegistry;
class Environment;

class CANWrap : public ConnectionWrap<CANWrap, uv_pipe_t> {
 public:
  enum SocketType {
    SOCKET
  };

  static v8::MaybeLocal<v8::Object> Instantiate(Environment* env,
                                                AsyncWrap* parent,
                                                SocketType type);
  static void Initialize(v8::Local<v8::Object> target,
                         v8::Local<v8::Value> unused,
                         v8::Local<v8::Context> context,
                         void* priv);

  static void RegisterExternalReferences(ExternalReferenceRegistry* registry);
  SET_NO_MEMORY_INFO()
  SET_MEMORY_INFO_NAME(CANWrap)
  SET_SELF_SIZE(CANWrap)

 private:
  CANWrap(Environment* env,
          v8::Local<v8::Object> object,
          ProviderType provider);

  static void New(const v8::FunctionCallbackInfo<v8::Value>& args);
  static void Bind(const v8::FunctionCallbackInfo<v8::Value>& args);
  static void Open(const v8::FunctionCallbackInfo<v8::Value>& args);
};

}  // namespace node

#endif  // defined(NODE_WANT_INTERNALS) && NODE_WANT_INTERNALS

#endif  // SRC_CAN_WRAP_H_
