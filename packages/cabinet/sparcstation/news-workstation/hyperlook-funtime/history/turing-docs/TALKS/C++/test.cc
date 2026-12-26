#include <stream.h>


template <class T>
class set {
public:
  virtual void insert(T*) = 0;
  virtual void remove(T*) = 0;
  virtual int is_member(T*) = 0;
  virtual T* first() = 0;
  virtual T* next() = 0;
  virtual ~set() {}
};


int main()
{
  cout << "Hello World!\n";
  return 0;
}


