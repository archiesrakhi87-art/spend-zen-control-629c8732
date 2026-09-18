"""Demo of an AutoRepr metaclass and a track_instances class decorator."""


class AutoRepr(type):
    """Metaclass that auto-generates __repr__ from instance attributes."""

    def __new__(mcs, name, bases, namespace):
        def __repr__(self):
            attrs = ", ".join(f"{key}={value!r}" for key, value in vars(self).items())
            return f"{type(self).__name__}({attrs})"

        namespace.setdefault("__repr__", __repr__)
        return super().__new__(mcs, name, bases, namespace)


def track_instances(cls):
    """Class decorator that records every instance in cls.instances."""
    cls.instances = []

    original_init = cls.__init__

    def __init__(self, *args, **kwargs):
        original_init(self, *args, **kwargs)
        cls.instances.append(self)

    cls.__init__ = __init__
    return cls


@track_instances
class Person(metaclass=AutoRepr):
    def __init__(self, name, age):
        self.name = name
        self.age = age


if __name__ == "__main__":
    alice = Person("Alice", 30)
    bob = Person("Bob", 25)

    print(alice)
    print(bob)
    print(Person.instances)
