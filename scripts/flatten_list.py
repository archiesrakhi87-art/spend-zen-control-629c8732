"""Generator that flattens a nested list of arbitrary depth."""


def flatten_list(nested_list):
    """Yield each non-list element of nested_list in left-to-right order."""
    for item in nested_list:
        if isinstance(item, list):
            yield from flatten_list(item)
        else:
            yield item


if __name__ == "__main__":
    nested_list = [1, [2, 3, [4, 5]], 6, [7, [8, [9]]]]
    result = list(flatten_list(nested_list))
    print(result)  # [1, 2, 3, 4, 5, 6, 7, 8, 9]
